from collections import Counter, defaultdict
import re
from typing import Any

import pandas as pd

FALLBACK_STOPWORDS = {
    "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
    "any", "are", "as", "at", "be", "because", "been", "before", "being", "below",
    "between", "both", "but", "by", "can", "could", "did", "do", "does", "doing",
    "down", "during", "each", "few", "for", "from", "further", "had", "has", "have",
    "having", "he", "her", "here", "hers", "herself", "him", "himself", "his", "how",
    "i", "if", "in", "into", "is", "it", "its", "itself", "just", "me", "more", "most",
    "my", "myself", "no", "nor", "not", "now", "of", "off", "on", "once", "only", "or",
    "other", "our", "ours", "ourselves", "out", "over", "own", "same", "she", "should",
    "so", "some", "such", "than", "that", "the", "their", "theirs", "them", "themselves",
    "then", "there", "these", "they", "this", "those", "through", "to", "too", "under",
    "until", "up", "very", "was", "we", "were", "what", "when", "where", "which", "while",
    "who", "whom", "why", "will", "with", "would", "you", "your", "yours", "yourself",
    "yourselves",
}

TOPIC_KEYWORDS = {
    "Travel": {"travel", "trip", "beach", "destination", "explore", "holiday", "adventure", "vacation"},
    "Food": {"food", "recipe", "restaurant", "coffee", "brunch", "dinner", "drink", "cooking", "delicious"},
    "Fashion": {"fashion", "style", "outfit", "clothing", "collection", "dress", "wear", "lookbook"},
    "Fitness": {"fitness", "workout", "training", "gym", "exercise", "running", "yoga", "wellness"},
    "Beauty": {"beauty", "skincare", "makeup", "haircare", "glow", "skin", "cosmetics"},
    "Technology": {"technology", "tech", "software", "device", "app", "digital", "ai", "gadget"},
    "Business and marketing": {"business", "brand", "launch", "product", "marketing", "growth", "campaign"},
    "Sports": {"sports", "match", "football", "basketball", "tennis", "athlete", "championship"},
    "Education": {"learn", "learning", "tips", "guide", "lesson", "tutorial", "study", "education"},
}
HASHTAG_PATTERN = re.compile(r"(?<!\w)#([\w]+)", flags=re.UNICODE)
URL_PATTERN = re.compile(r"(?:https?://|www\.)\S+", flags=re.IGNORECASE)
MENTION_PATTERN = re.compile(r"(?<!\w)@[\w.]+", flags=re.UNICODE)
WORD_PATTERN = re.compile(r"[^\W_][\w'-]*", flags=re.UNICODE)


def _optional_text(value: object) -> str | None:
    if not pd.api.types.is_scalar(value):
        return None
    if value is None or pd.isna(value):
        return None
    text = str(value).strip()
    return text or None


def _get_stopwords() -> tuple[set[str], str]:
    try:
        from nltk.corpus import stopwords

        return set(stopwords.words("english")), "nltk"
    except (ImportError, LookupError):
        return FALLBACK_STOPWORDS, "built-in fallback (NLTK stopwords corpus unavailable)"


def _hashtags_from_column(value: object) -> set[str]:
    text = _optional_text(value)
    if text is None:
        return set()

    hashtags = {match.casefold() for match in HASHTAG_PATTERN.findall(text)}
    # Hashtag columns are also commonly stored as comma/space-separated names without '#'.
    for item in re.split(r"[,;|\s]+", text):
        candidate = item.strip().lstrip("#").strip()
        candidate = re.sub(r"[^\w]", "", candidate, flags=re.UNICODE)
        if candidate:
            hashtags.add(candidate.casefold())
    return hashtags


def _caption_hashtags(value: object) -> set[str]:
    text = _optional_text(value)
    if text is None:
        return set()
    return {match.casefold() for match in HASHTAG_PATTERN.findall(text)}


def _caption_keywords(value: object, stopwords: set[str]) -> list[str]:
    text = _optional_text(value)
    if text is None:
        return []
    text = URL_PATTERN.sub(" ", text)
    text = MENTION_PATTERN.sub(" ", text)
    text = HASHTAG_PATTERN.sub(" ", text)
    words = [word.casefold() for word in WORD_PATTERN.findall(text)]
    return [word for word in words if len(word) >= 3 and not word.isnumeric() and word not in stopwords]


def _count_metric(value: object) -> int:
    numeric = pd.to_numeric(value, errors="coerce")
    if pd.isna(numeric) or not float(numeric).is_integer() or numeric < 0:
        return 0
    return int(numeric)


def analyze_trends(dataset: pd.DataFrame) -> dict[str, Any]:
    stopwords, stopword_source = _get_stopwords()
    has_hashtag_column = "hashtags" in dataset.columns
    has_caption_column = "caption" in dataset.columns
    has_platform_column = "platform" in dataset.columns
    rows = dataset.reset_index(drop=True)

    hashtag_posts: dict[str, list[dict[str, Any]]] = defaultdict(list)
    keyword_frequency: Counter[str] = Counter()
    keyword_post_counts: Counter[str] = Counter()
    topic_post_counts: Counter[str] = Counter()
    topic_keywords: dict[str, Counter[str]] = defaultdict(Counter)
    platform_hashtag_posts: dict[str, dict[str, list[dict[str, Any]]]] = defaultdict(lambda: defaultdict(list))

    for _, row in rows.iterrows():
        post_hashtags = set()
        if has_hashtag_column:
            post_hashtags.update(_hashtags_from_column(row.get("hashtags")))
        if has_caption_column:
            post_hashtags.update(_caption_hashtags(row.get("caption")))

        engagement = sum(_count_metric(row.get(column)) for column in ("likes", "comments", "shares"))
        reach = _count_metric(row.get("reach"))
        engagement_rate = engagement / reach * 100 if reach > 0 else None
        platform = _optional_text(row.get("platform")) or "Unknown"
        post_data = {"platform": platform, "engagement": engagement, "engagement_rate": engagement_rate}

        for hashtag in post_hashtags:
            hashtag_posts[hashtag].append(post_data)
            platform_hashtag_posts[platform][hashtag].append(post_data)

        words = _caption_keywords(row.get("caption"), stopwords) if has_caption_column else []
        word_set = set(words)
        keyword_frequency.update(words)
        keyword_post_counts.update(word_set)
        for topic, topic_words in TOPIC_KEYWORDS.items():
            matches = word_set.intersection(topic_words)
            if matches:
                topic_post_counts[topic] += 1
                topic_keywords[topic].update(matches)

    hashtags = []
    for hashtag, posts in hashtag_posts.items():
        valid_rates = [post["engagement_rate"] for post in posts if post["engagement_rate"] is not None]
        hashtags.append({
            "hashtag": hashtag,
            "post_count": len(posts),
            "total_engagement": sum(post["engagement"] for post in posts),
            "average_engagement": round(sum(post["engagement"] for post in posts) / len(posts), 2),
            "average_engagement_rate": round(sum(valid_rates) / len(valid_rates), 2) if valid_rates else None,
        })
    hashtags.sort(key=lambda item: (-item["post_count"], -item["total_engagement"], item["hashtag"]))

    keywords = [
        {"keyword": word, "frequency": count, "post_count": keyword_post_counts[word]}
        for word, count in keyword_frequency.most_common(50)
    ]
    topics = [
        {
            "topic": topic,
            "post_count": count,
            "keywords": [word for word, _ in topic_keywords[topic].most_common(8)],
        }
        for topic, count in topic_post_counts.most_common()
    ]

    platform_trends = []
    if has_platform_column:
        for platform, platform_hashtags in platform_hashtag_posts.items():
            ranked_hashtags = sorted(platform_hashtags.items(), key=lambda item: (-len(item[1]), item[0]))
            posts_with_hashtags = len({id(post) for posts in platform_hashtags.values() for post in posts})
            platform_trends.append({
                "platform": platform,
                "posts_with_hashtags": posts_with_hashtags,
                "hashtags": [
                    {"hashtag": hashtag, "post_count": len(posts)}
                    for hashtag, posts in ranked_hashtags[:10]
                ],
            })
        platform_trends.sort(key=lambda item: item["platform"].casefold())

    insights = []
    if hashtags:
        top_hashtag = hashtags[0]
        insights.append(f"Most frequently used hashtag is #{top_hashtag['hashtag']} ({top_hashtag['post_count']} posts).")
    if keywords:
        top_keyword = keywords[0]
        insights.append(
            f"Most frequent caption keyword is '{top_keyword['keyword']}' "
            f"({top_keyword['frequency']} mentions across {top_keyword['post_count']} posts)."
        )

    has_text_source = has_hashtag_column or has_caption_column
    result = {
        "status": "empty" if not len(rows.index) else "available" if has_text_source else "unavailable",
        "posts_analyzed": int(len(rows.index)),
        "hashtags_source": [
            source
            for source, exists in (("hashtags column", has_hashtag_column), ("caption hashtags", has_caption_column))
            if exists
        ],
        "trending_hashtags": hashtags[:50],
        "popular_keywords": keywords,
        "topics": topics,
        "platform_trends": platform_trends,
        "insights": insights,
        "topic_method": "Rule-based groups: captions are tokenized and compared with small, documented keyword sets; this is not machine-learning topic modeling.",
        "stopwords_source": stopword_source,
        "available_fields": {
            "hashtags": has_hashtag_column,
            "caption": has_caption_column,
            "platform": has_platform_column,
        },
    }
    if len(rows.index) and not has_text_source:
        result["message"] = "This dataset has no hashtags or caption column for trend analysis."
    return result

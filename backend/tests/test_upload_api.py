from io import BytesIO
import unittest
from unittest.mock import patch

import pandas as pd
from fastapi.testclient import TestClient

from app.main import app
from app.services.data_processing import calculate_analytics
from app.services.engagement_prediction import (
    CATEGORICAL_FEATURES,
    NUMERIC_FEATURES,
    invalidate_engagement_model,
    train_engagement_model,
)
from app.services.sentiment_analysis import analyze_audience_comments
from app.services.trend_detection import analyze_trends


def make_training_dataset(row_count: int) -> pd.DataFrame:
    return pd.DataFrame([
        {
            "platform": "Instagram" if row_number % 2 else "TikTok",
            "post_type": "Reel" if row_number % 3 else "Image",
            "reach": 100 + row_number * 25,
            "impressions": 180 + row_number * 40,
            "likes": 8 + row_number * 2,
            "comments": 1 + row_number % 7,
            "shares": row_number % 5,
        }
        for row_number in range(1, row_count + 1)
    ])


class UploadApiTests(unittest.TestCase):
    def setUp(self) -> None:
        invalidate_engagement_model()
        self.client = TestClient(app)

    def test_engagement_model_trains_compares_candidates_and_predicts(self) -> None:
        dataset = make_training_dataset(60)
        status = train_engagement_model(dataset)

        self.assertEqual(status["status"], "ready")
        self.assertEqual(status["training_records"], 60)
        self.assertEqual(status["test_records"], 15)
        self.assertEqual(
            status["feature_columns"],
            [*CATEGORICAL_FEATURES, *NUMERIC_FEATURES],
        )
        self.assertNotIn("likes", status["feature_columns"])
        self.assertNotIn("comments", status["feature_columns"])
        self.assertNotIn("shares", status["feature_columns"])
        self.assertIn("Mean baseline", status["candidate_results"])
        self.assertIn("RandomForestRegressor", status["candidate_results"])
        self.assertIn(status["model_name"], status["candidate_results"])
        self.assertGreaterEqual(status["evaluation"]["mae"], 0)
        self.assertGreaterEqual(status["evaluation"]["rmse"], 0)
        self.assertEqual(len(status["candidate_results"]), 2)

        prediction = self.client.post("/api/prediction", json={
            "platform": "Instagram",
            "post_type": "Reel",
            "reach": 1500,
            "impressions": 2300,
        })

        self.assertEqual(prediction.status_code, 200)
        self.assertGreaterEqual(prediction.json()["predicted_engagement"], 0)
        self.assertAlmostEqual(
            prediction.json()["estimated_engagement_rate"],
            prediction.json()["predicted_engagement"] / 1500 * 100,
            places=2,
        )
        self.assertTrue(prediction.json()["is_estimate"])

    def test_prediction_validation_and_missing_model(self) -> None:
        status = self.client.get("/api/prediction/model-status")
        self.assertEqual(status.status_code, 200)
        self.assertEqual(status.json()["status"], "not_ready")

        unavailable = self.client.post("/api/prediction", json={
            "platform": "Instagram",
            "post_type": "Reel",
            "reach": 100,
            "impressions": 150,
        })
        self.assertEqual(unavailable.status_code, 409)

        invalid_input = self.client.post("/api/prediction", json={
            "platform": "Instagram",
            "post_type": "Reel",
            "reach": 0,
            "impressions": 150,
        })
        self.assertEqual(invalid_input.status_code, 422)

    def test_insufficient_dataset_does_not_train_model(self) -> None:
        status = train_engagement_model(make_training_dataset(12))

        self.assertEqual(status["status"], "unavailable")
        self.assertIn("At least 20 usable records", status["message"])
        self.assertEqual(status["training_records"], 12)

    def test_upload_trains_model_and_new_upload_replaces_it(self) -> None:
        first_csv = make_training_dataset(24).to_csv(index=False).encode("utf-8")
        first_upload = self.client.post(
            "/api/upload",
            files={"file": ("first_training.csv", first_csv, "text/csv")},
        )
        self.assertEqual(first_upload.status_code, 200)
        self.assertEqual(self.client.get("/api/prediction/model-status").json()["status"], "ready")
        self.assertEqual(self.client.get("/api/prediction/model-status").json()["training_records"], 24)

        second_csv = make_training_dataset(12).to_csv(index=False).encode("utf-8")
        second_upload = self.client.post(
            "/api/upload",
            files={"file": ("second_training.csv", second_csv, "text/csv")},
        )
        self.assertEqual(second_upload.status_code, 200)
        updated_status = self.client.get("/api/prediction/model-status").json()
        self.assertEqual(updated_status["status"], "unavailable")
        self.assertEqual(updated_status["training_records"], 12)
        self.assertEqual(self.client.post("/api/prediction", json={
            "platform": "Instagram",
            "post_type": "Reel",
            "reach": 150,
            "impressions": 250,
        }).status_code, 409)

    def test_health_routes_and_existing_root(self) -> None:
        self.assertEqual(self.client.get("/").json(), {"message": "SocialPulse AI API"})
        self.assertEqual(self.client.get("/health").json(), {"status": "ok"})
        self.assertEqual(self.client.get("/api/health").json(), {"status": "ok"})

    def test_upload_csv_and_read_latest_analytics(self) -> None:
        csv_data = (
            b"Likes,Comments,Shares,Reach,Impressions\n"
            b"10,2,1,100,150\n"
            b"5,0,2,0,80\n"
        )
        response = self.client.post(
            "/api/upload",
            files={"file": ("posts.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 200)
        expected_kpis = {
            "total_posts": 2,
            "total_likes": 15,
            "total_comments": 2,
            "total_shares": 3,
            "total_engagement": 20,
            "average_engagement_rate": 13.0,
            "total_reach": 100,
            "total_impressions": 230,
        }
        analytics = response.json()["analytics"]
        self.assertEqual({key: analytics[key] for key in expected_kpis}, expected_kpis)
        self.assertEqual(analytics["engagement_trends"], [])
        self.assertEqual(analytics["content_performance"], [])
        self.assertEqual(analytics["post_type_distribution"], [])
        self.assertEqual(analytics["available_fields"]["posting_date"], False)
        self.assertEqual(analytics["available_fields"]["post_type"], False)
        self.assertEqual(analytics["sentiment"]["status"], "unavailable")
        self.assertEqual(analytics["sentiment"]["total_analyzed_comments"], 0)
        self.assertEqual(analytics["trend_analysis"]["status"], "unavailable")
        self.assertEqual(analytics["trend_analysis"]["trending_hashtags"], [])
        self.assertEqual(self.client.get("/api/analytics").json(), analytics)

    def test_sentiment_classifies_positive_negative_and_neutral_comments(self) -> None:
        dataset = pd.DataFrame({
            "audience_comments": [
                "I absolutely love this, it's wonderful!",
                "This is terrible and I hate it.",
                "The meeting is tomorrow at 3.",
            ]
        })

        sentiment = analyze_audience_comments(dataset)

        self.assertEqual(sentiment["status"], "available")
        self.assertEqual(sentiment["total_analyzed_comments"], 3)
        self.assertEqual(sentiment["positive_count"], 1)
        self.assertEqual(sentiment["negative_count"], 1)
        self.assertEqual(sentiment["neutral_count"], 1)
        self.assertEqual(sentiment["positive_percentage"], 33.33)
        self.assertEqual(sentiment["negative_percentage"], 33.33)
        self.assertEqual(sentiment["neutral_percentage"], 33.33)
        self.assertEqual(
            [comment["sentiment"] for comment in sentiment["comments"]],
            ["Positive", "Negative", "Neutral"],
        )
        self.assertTrue(all(-1 <= comment["compound_score"] <= 1 for comment in sentiment["comments"]))

    def test_sentiment_skips_empty_and_invalid_comments(self) -> None:
        dataset = pd.DataFrame({
            "audience_comments": ["", "   ", None, float("nan"), 42, ["not", "scalar"]]
        })

        sentiment = analyze_audience_comments(dataset)

        self.assertEqual(sentiment["status"], "available")
        self.assertEqual(sentiment["total_analyzed_comments"], 0)
        self.assertEqual(sentiment["empty_comments_skipped"], 4)
        self.assertEqual(sentiment["invalid_comments_skipped"], 2)
        self.assertEqual(sentiment["comments"], [])

    def test_sentiment_reports_missing_vader_lexicon(self) -> None:
        dataset = pd.DataFrame({"audience_comments": ["A useful comment."]})
        setup_error = RuntimeError(
            "The NLTK VADER lexicon is missing. Run the documented downloader command."
        )

        with patch(
            "app.services.sentiment_analysis._get_vader_analyzer",
            side_effect=setup_error,
        ):
            sentiment = analyze_audience_comments(dataset)

        self.assertEqual(sentiment["status"], "error")
        self.assertIn("VADER lexicon is missing", sentiment["message"])

    def test_upload_api_exposes_missing_vader_resource_error(self) -> None:
        csv_data = (
            b"likes,comments,shares,reach,impressions,audience_comments\n"
            b"10,2,1,100,150,A useful comment.\n"
        )
        setup_error = RuntimeError(
            "The NLTK VADER lexicon is missing. Run the documented downloader command."
        )

        with patch(
            "app.services.sentiment_analysis._get_vader_analyzer",
            side_effect=setup_error,
        ):
            response = self.client.post(
                "/api/upload",
                files={"file": ("missing_vader.csv", csv_data, "text/csv")},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["analytics"]["sentiment"]["status"], "error")
        self.assertIn(
            "VADER lexicon is missing",
            response.json()["analytics"]["sentiment"]["message"],
        )

    def test_sentiment_is_unavailable_without_audience_comments_column(self) -> None:
        sentiment = analyze_audience_comments(pd.DataFrame({"caption": ["A post"]}))

        self.assertEqual(sentiment["status"], "unavailable")
        self.assertIn("audience_comments", sentiment["message"])
        self.assertEqual(sentiment["comments"], [])

    def test_upload_api_includes_individual_sentiment_records(self) -> None:
        csv_data = (
            b"likes,comments,shares,reach,impressions,audience_comments\n"
            b"10,2,1,100,150,I love this post!\n"
            b"5,0,2,80,100,This is awful and disappointing.\n"
            b"3,1,0,60,90,The event starts at noon.\n"
        )
        response = self.client.post(
            "/api/upload",
            files={"file": ("sentiment_posts.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 200)
        analytics = response.json()["analytics"]
        self.assertEqual(analytics["total_posts"], 3)
        self.assertEqual(analytics["sentiment"]["total_analyzed_comments"], 3)
        self.assertEqual(
            [comment["sentiment"] for comment in analytics["sentiment"]["comments"]],
            ["Positive", "Negative", "Neutral"],
        )
        self.assertEqual(self.client.get("/api/analytics").json()["sentiment"], analytics["sentiment"])

    def test_optional_columns_build_chart_and_post_analytics(self) -> None:
        csv_data = (
            b"post_id,Platform,Caption,Format,Published At,Likes,Comments,Shares,Reach,Impressions\n"
            b"IG-101,Instagram,Spring edit,Reel,2025-03-02T10:00:00Z,120,12,8,1000,1500\n"
            b"IG-102,Instagram,Studio notes,Image,2025-03-01T10:00:00Z,50,5,5,500,700\n"
            b"IG-103,TikTok,Weekend light,Image,2025-03-02T09:00:00Z,80,20,10,1000,1300\n"
            b"IG-104,Instagram,Behind the scenes,Reel,not-a-date,40,0,10,400,500\n"
        )
        response = self.client.post(
            "/api/upload",
            files={"file": ("dated_posts.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 200)
        analytics = response.json()["analytics"]
        self.assertEqual(analytics["total_posts"], 4)
        self.assertEqual(analytics["total_engagement"], 360)
        self.assertEqual(analytics["average_engagement_rate"], 12.38)
        self.assertEqual(analytics["engagement_trends"], [
            {"date": "2025-03-01", "likes": 50, "comments": 5, "shares": 5, "total_engagement": 60},
            {"date": "2025-03-02", "likes": 200, "comments": 32, "shares": 18, "total_engagement": 250},
        ])
        self.assertEqual(analytics["content_performance"], [
            {"post_type": "Reel", "post_count": 2, "total_engagement": 190, "average_engagement_rate": 13.25},
            {"post_type": "Image", "post_count": 2, "total_engagement": 170, "average_engagement_rate": 11.5},
        ])
        self.assertEqual(analytics["post_type_distribution"], [
            {"post_type": "Image", "post_count": 2, "percentage": 50.0},
            {"post_type": "Reel", "post_count": 2, "percentage": 50.0},
        ])
        self.assertEqual(
            [post["post_id"] for post in analytics["recent_posts"]],
            ["IG-101", "IG-103", "IG-102", "IG-104"],
        )
        self.assertIsNone(analytics["recent_posts"][-1]["posting_date"])
        self.assertEqual(
            [post["post_id"] for post in analytics["top_posts"]],
            ["IG-101", "IG-103", "IG-102", "IG-104"],
        )
        self.assertEqual(analytics["recent_posts"][0]["platform"], "Instagram")
        self.assertEqual(analytics["recent_posts"][0]["caption"], "Spring edit")

    def test_platform_type_and_date_filters_recalculate_analytics(self) -> None:
        csv_data = (
            b"post_id,platform,caption,post_type,posting_date,likes,comments,shares,reach,impressions\n"
            b"P-1,Instagram,Launch,Reel,2026-04-01,10,2,1,100,150\n"
            b"P-2,Instagram,Studio,Image,2026-04-02,20,4,2,200,300\n"
            b"P-3,TikTok,Creator,Reel,2026-04-03,30,5,5,100,180\n"
            b"P-4,TikTok,Update,Image,2026-04-04,2,1,0,50,80\n"
        )
        upload = self.client.post(
            "/api/upload",
            files={"file": ("filter_posts.csv", csv_data, "text/csv")},
        )
        self.assertEqual(upload.status_code, 200)
        unfiltered = self.client.get("/api/analytics").json()
        self.assertEqual(len(unfiltered["posts"]), 4)
        self.assertEqual(unfiltered["filter_options"], {
            "platforms": ["Instagram", "TikTok"],
            "post_types": ["Image", "Reel"],
        })
        self.assertEqual(unfiltered["platform_performance"][0]["platform"], "TikTok")

        platform_filtered = self.client.get("/api/analytics", params={"platform": "Instagram"})
        self.assertEqual(platform_filtered.status_code, 200)
        self.assertEqual(platform_filtered.json()["total_posts"], 2)
        self.assertEqual(platform_filtered.json()["total_engagement"], 39)
        self.assertEqual(platform_filtered.json()["average_engagement_rate"], 13.0)
        self.assertEqual([post["post_id"] for post in platform_filtered.json()["posts"]], ["P-2", "P-1"])

        type_filtered = self.client.get("/api/analytics", params={"post_type": "Reel"})
        self.assertEqual(type_filtered.status_code, 200)
        self.assertEqual(type_filtered.json()["total_engagement"], 53)

        date_filtered = self.client.get(
            "/api/analytics",
            params={"start_date": "2026-04-02", "end_date": "2026-04-03"},
        )
        self.assertEqual(date_filtered.status_code, 200)
        self.assertEqual(date_filtered.json()["total_posts"], 2)
        self.assertEqual(date_filtered.json()["total_engagement"], 66)

        combined = self.client.get(
            "/api/analytics",
            params={"platform": "tiktok", "post_type": "Image"},
        )
        self.assertEqual(combined.status_code, 200)
        self.assertEqual(combined.json()["total_posts"], 1)
        self.assertEqual(combined.json()["total_engagement"], 3)

        invalid_range = self.client.get(
            "/api/analytics",
            params={"start_date": "2026-04-04", "end_date": "2026-04-01"},
        )
        self.assertEqual(invalid_range.status_code, 400)

    def test_trend_detection_deduplicates_hashtags_and_calculates_performance(self) -> None:
        dataset = pd.DataFrame([
            {
                "platform": "Instagram",
                "caption": "The best summer style #Summer #Food! https://example.com/the",
                "hashtags": "#Food, #summer",
                "likes": 10,
                "comments": 2,
                "shares": 3,
                "reach": 100,
                "impressions": 150,
            },
            {
                "platform": "Instagram",
                "caption": "A delicious coffee guide for makers. #FOOD https://example.com/coffee",
                "hashtags": "food; coffee",
                "likes": 20,
                "comments": 4,
                "shares": 1,
                "reach": 250,
                "impressions": 300,
            },
            {
                "platform": "TikTok",
                "caption": None,
                "hashtags": "#Food #Dance",
                "likes": 3,
                "comments": 1,
                "shares": 1,
                "reach": 50,
                "impressions": 90,
            },
        ])

        trends = analyze_trends(dataset)

        self.assertEqual(trends["status"], "available")
        self.assertEqual(trends["posts_analyzed"], 3)
        self.assertEqual(trends["hashtags_source"], ["hashtags column", "caption hashtags"])
        food = next(item for item in trends["trending_hashtags"] if item["hashtag"] == "food")
        self.assertEqual(food["post_count"], 3)
        self.assertEqual(food["total_engagement"], 45)
        self.assertEqual(food["average_engagement"], 15.0)
        self.assertEqual(food["average_engagement_rate"], 11.67)
        instagram = next(item for item in trends["platform_trends"] if item["platform"] == "Instagram")
        self.assertEqual(instagram["posts_with_hashtags"], 2)
        self.assertEqual(instagram["hashtags"][0], {"hashtag": "food", "post_count": 2})
        keyword_map = {item["keyword"]: item for item in trends["popular_keywords"]}
        self.assertNotIn("the", keyword_map)
        self.assertNotIn("https", keyword_map)
        self.assertIn("summer", keyword_map)
        self.assertIn("Food", {item["topic"] for item in trends["topics"]})
        self.assertTrue(trends["topic_method"].startswith("Rule-based groups"))
        self.assertTrue(trends["insights"])

    def test_trends_handle_missing_optional_fields_and_empty_dataset(self) -> None:
        metrics_only = pd.DataFrame([{
            "likes": 4,
            "comments": 1,
            "shares": 0,
            "reach": 50,
            "impressions": 80,
        }])
        trends_without_text = analyze_trends(metrics_only)
        self.assertEqual(trends_without_text["status"], "unavailable")
        self.assertEqual(trends_without_text["trending_hashtags"], [])
        self.assertEqual(trends_without_text["popular_keywords"], [])
        self.assertEqual(trends_without_text["platform_trends"], [])

        empty_trends = analyze_trends(pd.DataFrame(columns=["hashtags", "caption", "platform"]))
        self.assertEqual(empty_trends["status"], "empty")
        self.assertEqual(empty_trends["trending_hashtags"], [])
        self.assertEqual(empty_trends["topics"], [])

    def test_upload_api_includes_dataset_driven_trend_analysis(self) -> None:
        csv_data = (
            b"post_id,platform,caption,hashtags,likes,comments,shares,reach,impressions\n"
            b"P-1,Instagram,Travel guide #Summer,#summer;#Travel,10,2,3,100,150\n"
            b"P-2,TikTok,More summer ideas,#SUMMER,20,4,1,200,300\n"
        )
        response = self.client.post(
            "/api/upload",
            files={"file": ("trend_posts.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 200)
        trend_analysis = response.json()["analytics"]["trend_analysis"]
        self.assertEqual(trend_analysis["status"], "available")
        self.assertEqual(trend_analysis["posts_analyzed"], 2)
        self.assertEqual(trend_analysis["trending_hashtags"][0]["hashtag"], "summer")
        self.assertEqual(trend_analysis["trending_hashtags"][0]["post_count"], 2)
        self.assertEqual(len(trend_analysis["platform_trends"]), 2)
        self.assertEqual(self.client.get("/api/analytics").json()["trend_analysis"], trend_analysis)

    def test_empty_dataframe_returns_empty_chart_and_post_data(self) -> None:
        empty_dataset = pd.DataFrame(
            columns=["likes", "comments", "shares", "reach", "impressions"]
        )

        analytics = calculate_analytics(empty_dataset)

        self.assertEqual(analytics["total_posts"], 0)
        self.assertEqual(analytics["total_engagement"], 0)
        self.assertEqual(analytics["engagement_trends"], [])
        self.assertEqual(analytics["content_performance"], [])
        self.assertEqual(analytics["post_type_distribution"], [])
        self.assertEqual(analytics["recent_posts"], [])
        self.assertEqual(analytics["top_posts"], [])

    def test_upload_excel(self) -> None:
        workbook = BytesIO()
        pd.DataFrame([{
            "likes": 3,
            "comments": 1,
            "shares": 1,
            "reach": 50,
            "impressions": 100,
        }]).to_excel(workbook, index=False)

        response = self.client.post(
            "/api/upload",
            files={
                "file": (
                    "posts.xlsx",
                    workbook.getvalue(),
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["analytics"]["total_engagement"], 5)
        self.assertEqual(response.json()["analytics"]["average_engagement_rate"], 10.0)

    def test_reject_unsupported_file_type(self) -> None:
        response = self.client.post(
            "/api/upload",
            files={"file": ("posts.json", b"{}", "application/json")},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("Unsupported file format", response.json()["detail"])

    def test_reject_corrupt_excel_file(self) -> None:
        response = self.client.post(
            "/api/upload",
            files={"file": ("posts.xlsx", b"not an Excel workbook", "application/octet-stream")},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("Could not read the uploaded file", response.json()["detail"])

    def test_reject_missing_columns(self) -> None:
        csv_data = b"likes,comments\n1,2\n"
        response = self.client.post(
            "/api/upload",
            files={"file": ("incomplete.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("shares, reach, impressions", response.json()["detail"])

    def test_reject_file_without_data_rows(self) -> None:
        csv_data = b"likes,comments,shares,reach,impressions\n"
        response = self.client.post(
            "/api/upload",
            files={"file": ("empty.csv", csv_data, "text/csv")},
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("no data rows", response.json()["detail"])


if __name__ == "__main__":
    unittest.main()

# SocialPulse AI – AI-Powered Social Media Intelligence Platform

SocialPulse AI is an AI-powered social media analytics platform designed to help users understand social media performance through data analytics, machine learning, sentiment analysis, and generative AI.

Users can upload social media datasets and explore engagement metrics, audience sentiment, content performance, trends, and AI-generated content suggestions through an interactive dashboard.

## Key Features

- **Dataset Upload:** Upload social media data using CSV files for analysis.
- **Social Media Analytics:** Analyze engagement, reach, impressions, likes, comments, shares, and content performance.
- **Engagement Prediction:** Estimate engagement performance using machine learning.
- **Sentiment Analysis:** Classify audience comments as positive, negative, or neutral.
- **Trend Detection:** Identify popular hashtags and patterns from uploaded datasets.
- **AI Content Studio:** Generate content ideas, captions, and hashtags using Google Gemini.
- **Dataset History:** Access previously uploaded datasets and their analytics.
- **Interactive Dashboard:** Explore insights through visualizations and performance metrics.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Backend | Python, FastAPI |
| Data Processing | Pandas, NumPy |
| Machine Learning | Scikit-learn |
| NLP | NLTK |
| Generative AI | Google Gemini API |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Data Visualization | Recharts |
| Development Tools | VS Code, Git, GitHub |

## Project Structure

```text
SocialPulse-AI/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   ├── services/
│   │   ├── database.py
│   │   ├── models.py
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   └── components/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/bhumika28work-prog/SocialPulse-AI.git
cd SocialPulse-AI
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a `.env` file inside the `backend` directory using `.env.example` as a reference.

Configure the required environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key

DB_HOST=localhost
DB_PORT=5432
DB_NAME=socialpulse_ai
DB_USER=your_database_user
DB_PASSWORD=your_database_password
```

Use your own credentials. Never commit your `.env` file or expose API keys and database passwords.

Make sure PostgreSQL is installed, running, and the configured database exists.

### 4. Run the Backend

From the `backend` directory:

```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
```

Backend: `http://127.0.0.1:8001`

API Documentation: `http://127.0.0.1:8001/docs`

### 5. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

`http://localhost:5173`

## Important Notes

- Analytics and trend detection are based on the datasets uploaded by users.
- Engagement predictions are estimates and should not be treated as guaranteed results.
- Sentiment analysis requires audience comments in the uploaded dataset.
- AI-powered content generation requires a valid Google Gemini API key.
- Database access requires a configured PostgreSQL instance.

## Future Enhancements

- Integration with official social media platform APIs.
- Automated social media data synchronization.
- Scheduled analytics and reporting.
- Advanced predictive analytics.
- Personalized content recommendations.

## Author

**Bhumika Chandravanshi**

B.Tech – Data Science

[GitHub Profile](https://github.com/bhumika28work-prog)

---

*SocialPulse AI – Turning Social Media Data into Actionable Insights.*

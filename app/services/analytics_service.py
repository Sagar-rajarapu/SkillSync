from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy import func, and_
from sqlalchemy.orm import Session
from app.models.models import JobApplication, Resume, Job
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression

class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db

    async def get_recruitment_metrics(self, 
                                    start_date: datetime,
                                    end_date: datetime) -> Dict:
        """Calculate key recruitment metrics"""
        try:
            # Get applications in date range
            applications = self.db.query(JobApplication).filter(
                and_(
                    JobApplication.created_at >= start_date,
                    JobApplication.created_at <= end_date
                )
            ).all()

            # Calculate metrics
            total_applications = len(applications)
            status_counts = self._count_application_statuses(applications)
            time_to_hire = self._calculate_time_to_hire(applications)
            source_effectiveness = self._analyze_source_effectiveness(applications)
            
            return {
                "total_applications": total_applications,
                "status_breakdown": status_counts,
                "time_to_hire": time_to_hire,
                "source_effectiveness": source_effectiveness,
                "trends": self._calculate_trends(applications)
            }
        except Exception as e:
            raise Exception(f"Failed to calculate recruitment metrics: {str(e)}")

    def _count_application_statuses(self, applications: List[JobApplication]) -> Dict:
        """Count applications by status"""
        status_counts = {}
        for app in applications:
            status_counts[app.status] = status_counts.get(app.status, 0) + 1
        return status_counts

    def _calculate_time_to_hire(self, applications: List[JobApplication]) -> Dict:
        """Calculate average time to hire"""
        hire_times = []
        for app in applications:
            if app.status == "hired" and app.hired_date:
                time_to_hire = (app.hired_date - app.created_at).days
                hire_times.append(time_to_hire)
        
        if hire_times:
            return {
                "average": np.mean(hire_times),
                "median": np.median(hire_times),
                "min": min(hire_times),
                "max": max(hire_times)
            }
        return {"average": 0, "median": 0, "min": 0, "max": 0}

    def _analyze_source_effectiveness(self, applications: List[JobApplication]) -> Dict:
        """Analyze effectiveness of different application sources"""
        sources = {}
        for app in applications:
            source = app.source or "direct"
            if source not in sources:
                sources[source] = {"total": 0, "hired": 0}
            sources[source]["total"] += 1
            if app.status == "hired":
                sources[source]["hired"] += 1

        # Calculate conversion rates
        for source in sources:
            total = sources[source]["total"]
            hired = sources[source]["hired"]
            sources[source]["conversion_rate"] = (hired / total) if total > 0 else 0

        return sources

    def _calculate_trends(self, applications: List[JobApplication]) -> Dict:
        """Calculate application trends over time"""
        # Convert to pandas DataFrame
        df = pd.DataFrame([
            {
                "date": app.created_at.date(),
                "status": app.status,
                "source": app.source or "direct"
            }
            for app in applications
        ])

        if df.empty:
            return {"daily": [], "weekly": [], "forecast": []}

        # Daily trends
        daily = df.groupby("date").size().reset_index()
        daily.columns = ["date", "count"]

        # Weekly trends
        weekly = df.groupby(pd.Grouper(key="date", freq="W")).size().reset_index()
        weekly.columns = ["date", "count"]

        # Forecast next 4 weeks
        if len(weekly) > 4:
            forecast = self._forecast_applications(weekly)
        else:
            forecast = []

        return {
            "daily": daily.to_dict("records"),
            "weekly": weekly.to_dict("records"),
            "forecast": forecast
        }

    def _forecast_applications(self, weekly_data: pd.DataFrame) -> List[Dict]:
        """Forecast application numbers for next 4 weeks"""
        try:
            # Prepare data for forecasting
            X = np.arange(len(weekly_data)).reshape(-1, 1)
            y = weekly_data["count"].values

            # Fit linear regression
            model = LinearRegression()
            model.fit(X, y)

            # Predict next 4 weeks
            future_weeks = np.arange(len(weekly_data), len(weekly_data) + 4).reshape(-1, 1)
            predictions = model.predict(future_weeks)

            # Generate dates for predictions
            last_date = weekly_data["date"].iloc[-1]
            forecast_dates = [last_date + timedelta(weeks=i+1) for i in range(4)]

            return [
                {"date": date, "count": max(0, int(count))}
                for date, count in zip(forecast_dates, predictions)
            ]
        except Exception:
            return []

    async def get_skill_demand_analysis(self) -> Dict:
        """Analyze skill demand from job postings"""
        try:
            jobs = self.db.query(Job).all()
            skill_counts = {}
            total_jobs = len(jobs)

            for job in jobs:
                for skill in job.required_skills:
                    skill_counts[skill] = skill_counts.get(skill, 0) + 1

            # Calculate demand percentages
            skill_demand = {
                skill: {
                    "count": count,
                    "percentage": (count / total_jobs) * 100
                }
                for skill, count in skill_counts.items()
            }

            return {
                "total_jobs": total_jobs,
                "skill_demand": skill_demand,
                "top_skills": sorted(
                    skill_demand.items(),
                    key=lambda x: x[1]["count"],
                    reverse=True
                )[:10]
            }
        except Exception as e:
            raise Exception(f"Failed to analyze skill demand: {str(e)}")

def get_analytics():
    return {"message": "Analytics data from services"}
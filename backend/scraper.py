import random
from typing import List, Dict, Optional

async def scrape_candidates(job_title: str, location: str, websites: List[str], keywords: Optional[str] = None) -> List[Dict]:
    """
    Mock scraper for demonstration. In production, implement actual scraping logic
    for LinkedIn, Indeed, Glassdoor, and JobHai.
    """
    
    mock_names = [
        "Sarah Johnson", "Michael Chen", "Emily Rodriguez", "David Kim",
        "Jessica Martinez", "Alex Thompson", "Priya Patel", "James Wilson",
        "Maria Garcia", "Robert Lee", "Amanda Brown", "Christopher Davis"
    ]
    
    mock_companies = [
        "TechCorp", "InnovateLabs", "DataDynamics", "CloudSolutions",
        "DigitalVentures", "SmartSystems", "FutureTech", "AgileWorks"
    ]
    
    mock_skills = [
        ["Python", "JavaScript", "React", "Node.js"],
        ["Java", "Spring Boot", "Microservices", "AWS"],
        ["Data Science", "Machine Learning", "Python", "TensorFlow"],
        ["DevOps", "Kubernetes", "Docker", "CI/CD"],
        ["Frontend", "React", "TypeScript", "CSS"],
        ["Backend", "Python", "FastAPI", "PostgreSQL"]
    ]
    
    candidates = []
    num_candidates = random.randint(5, 12)
    
    for i in range(num_candidates):
        website = random.choice(websites)
        candidate = {
            "name": random.choice(mock_names),
            "email": f"candidate{i}@example.com",
            "phone": f"+1555{random.randint(1000000, 9999999)}",
            "location": location,
            "current_position": job_title,
            "company": random.choice(mock_companies),
            "source_website": website,
            "profile_url": f"https://{website.lower()}.com/profile/{i}",
            "skills": random.choice(mock_skills)
        }
        candidates.append(candidate)
    
    return candidates
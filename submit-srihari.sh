#!/bin/bash

curl -X POST "https://windbornesystems.com/career_applications.json" \
  -H "Content-Type: application/json" \
  -d '{
    "career_application": {
      "name": "Srihari Tadala",
      "email": "karthiksrihari75@gmail.com",
      "role": "Junior Web Developer",
      "notes": "My previous submission was incorrect, so I am resubmitting. I connect the dots between code and real-world operations. When our PSU deployment pipeline had issues, I didn’t just patch symptoms—I mapped the entire CI/CD flow to find root causes. I collaborate well because I always prioritize shared team understanding over individual hero moments.",
      "submission_url": "https://windborne-tracker-bice.vercel.app/",
      "portfolio_url": "https://sriharitadala.vercel.app/",
      "resume_url": "https://drive.google.com/file/d/1UpQ711Isa_2DqVTItS8bm6Lq3hpU1UC9/view?usp=sharing"
    }
  }'

echo -e "\n\n✅ Application submitted!"
echo "Check the response above for status code 200"

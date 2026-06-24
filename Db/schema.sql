CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) CHECK (role IN ('candidate','recruiter','admin')),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE companies (
    company_id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    industry VARCHAR(100),
    location VARCHAR(150)
);

CREATE TABLE recruiter_profiles (
    user_id INT REFERENCES users(user_id),
    company_id INT REFERENCES companies(company_id),
    designation VARCHAR(100),
    PRIMARY KEY (user_id)
);

CREATE TABLE candidate_profiles (
    user_id INT PRIMARY KEY REFERENCES users(user_id),
    headline VARCHAR(200),
    experience_years NUMERIC(3,1),
    location VARCHAR(150),
    resume_text TEXT  -- for full-text search
);

CREATE TABLE skills (
    skill_id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE jobs (
    job_id SERIAL PRIMARY KEY,
    company_id INT REFERENCES companies(company_id),
    posted_by INT REFERENCES users(user_id),
    title VARCHAR(150) NOT NULL,
    description TEXT,
    location VARCHAR(150),
    job_type VARCHAR(20) CHECK (job_type IN ('full-time','part-time','internship','contract')),
    min_experience NUMERIC(3,1),
    salary_min INT,
    salary_max INT,
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open','closed','draft')),
    posted_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE job_skills (
    job_id INT REFERENCES jobs(job_id),
    skill_id INT REFERENCES skills(skill_id),
    is_mandatory BOOLEAN DEFAULT TRUE,
    PRIMARY KEY (job_id, skill_id)
);

CREATE TABLE candidate_skills (
    user_id INT REFERENCES users(user_id),
    skill_id INT REFERENCES skills(skill_id),
    proficiency_level VARCHAR(20) CHECK (proficiency_level IN ('beginner','intermediate','expert')),
    PRIMARY KEY (user_id, skill_id)
);

CREATE TABLE applications (
    application_id SERIAL PRIMARY KEY,
    job_id INT REFERENCES jobs(job_id),
    candidate_id INT REFERENCES users(user_id),
    current_status VARCHAR(30) DEFAULT 'applied',
    applied_at TIMESTAMP DEFAULT NOW(),
    UNIQUE (job_id, candidate_id)
);

CREATE TABLE application_status_history (
    history_id SERIAL PRIMARY KEY,
    application_id INT REFERENCES applications(application_id),
    status VARCHAR(30) NOT NULL,
    changed_by INT REFERENCES users(user_id),
    changed_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE interviews (
    interview_id SERIAL PRIMARY KEY,
    application_id INT REFERENCES applications(application_id),
    round_number INT,
    scheduled_at TIMESTAMP,
    interviewer_id INT REFERENCES users(user_id),
    mode VARCHAR(20) CHECK (mode IN ('online','onsite','phone'))
);

CREATE TABLE interview_feedback (
    interview_id INT REFERENCES interviews(interview_id),
    rating INT CHECK (rating BETWEEN 1 AND 5),
    comments TEXT,
    recommendation VARCHAR(20) CHECK (recommendation IN ('hire','reject','hold')),
    PRIMARY KEY (interview_id)
);

CREATE TABLE job_views (
    view_id SERIAL PRIMARY KEY,
    job_id INT REFERENCES jobs(job_id),
    user_id INT REFERENCES users(user_id),
    viewed_at TIMESTAMP DEFAULT NOW()
);
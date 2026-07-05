def calculate_role_match(parsed_resume: dict, taxonomy: dict) -> dict:
    resume_skills = set(s.lower().strip() for s in parsed_resume.get("skills", []))

    required_skills = set(s.lower().strip() for s in taxonomy.get("required_skills", []))
    tools = set(s.lower().strip() for s in taxonomy.get("tools", []))
    certifications_required = set(s.lower().strip() for s in taxonomy.get("certifications", []))

    resume_certs = set(c.lower().strip() for c in parsed_resume.get("certifications", []))

    matched_skills = resume_skills & (required_skills | tools)
    missing_skills = (required_skills | tools) - resume_skills

    # Partial credit for certifications (fuzzy-ish: substring match)
    matched_certs = set()
    for req_cert in certifications_required:
        for resume_cert in resume_certs:
            if req_cert in resume_cert or resume_cert in req_cert:
                matched_certs.add(req_cert)

    missing_certs = certifications_required - matched_certs

    total_expected = len(required_skills | tools) or 1
    match_percentage = round((len(matched_skills) / total_expected) * 100, 1)

    return {
        "role_match_percentage": match_percentage,
        "matched_skills": sorted(matched_skills),
        "missing_skills": sorted(missing_skills),
        "matched_certifications": sorted(matched_certs),
        "missing_certifications": sorted(missing_certs),
    }


def calculate_ats_score(parsed_resume: dict) -> int:
    """Simple deterministic ATS-friendliness score based on structure completeness."""
    score = 0
    checks = [
        bool(parsed_resume.get("name")),
        bool(parsed_resume.get("email")),
        bool(parsed_resume.get("phone")),
        bool(parsed_resume.get("summary")),
        len(parsed_resume.get("education", [])) > 0,
        len(parsed_resume.get("experience", [])) > 0,
        len(parsed_resume.get("skills", [])) >= 5,
        len(parsed_resume.get("projects", [])) > 0,
    ]
    score = round((sum(checks) / len(checks)) * 100)
    return score
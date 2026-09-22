package com.wanted.resumematcher.dto;

import java.util.List;

public record MatchResult(
        String postingTitle,
        int matchScore,
        List<CategoryScore> categoryScores,
        StandardScores standardScores,
        List<String> matchedSkills,
        List<SkillGap> missingSkills,
        List<String> informationGaps,
        String applicationDeadline,
        List<String> coverLetterKeywords,
        List<InterviewQuestion> interviewQuestions,
        String summary
) {
    public record SkillGap(String skill, String suggestion) {
    }

    public record StandardScores(int skillFit, int experienceFit, int domainFit, int collaborationFit, int growthFit) {
    }

    public record CategoryScore(String category, int score, String comment) {
    }

    public record InterviewQuestion(String question, String tip) {
    }
}

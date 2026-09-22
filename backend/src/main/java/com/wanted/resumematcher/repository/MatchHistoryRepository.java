package com.wanted.resumematcher.repository;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.wanted.resumematcher.dto.MatchHistoryEntry;
import com.wanted.resumematcher.dto.MatchResult;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class MatchHistoryRepository {

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public MatchHistoryRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public UUID save(String clientId, MatchResult result) {
        String sql = """
                INSERT INTO match_results
                    (client_id, posting_title, match_score, category_scores, standard_scores, matched_skills,
                     missing_skills, information_gaps, application_deadline,
                     cover_letter_keywords, interview_questions, summary)
                VALUES (?, ?, ?, ?::jsonb, ?::jsonb, ?::jsonb, ?::jsonb, ?::jsonb, ?, ?::jsonb, ?::jsonb, ?)
                RETURNING id
                """;
        return jdbcTemplate.queryForObject(sql, UUID.class,
                clientId,
                result.postingTitle() == null ? "" : result.postingTitle(),
                result.matchScore(),
                toJson(result.categoryScores()),
                toJson(result.standardScores()),
                toJson(result.matchedSkills()),
                toJson(result.missingSkills()),
                toJson(result.informationGaps()),
                result.applicationDeadline() == null ? "" : result.applicationDeadline(),
                toJson(result.coverLetterKeywords()),
                toJson(result.interviewQuestions()),
                result.summary());
    }

    public List<MatchHistoryEntry> findRecent(String clientId, int limit) {
        String sql = """
                SELECT id, posting_title, match_score, summary, created_at
                FROM match_results
                WHERE client_id = ?
                ORDER BY created_at DESC
                LIMIT ?
                """;
        return jdbcTemplate.query(sql, (rs, rowNum) -> new MatchHistoryEntry(
                UUID.fromString(rs.getString("id")),
                rs.getString("posting_title"),
                rs.getInt("match_score"),
                rs.getString("summary"),
                rs.getTimestamp("created_at").toInstant()
        ), clientId, limit);
    }

    public Optional<MatchResult> findById(UUID id) {
        String sql = """
                SELECT posting_title, match_score, category_scores, standard_scores, matched_skills, missing_skills,
                       information_gaps, application_deadline, cover_letter_keywords,
                       interview_questions, summary
                FROM match_results
                WHERE id = ?
                """;
        List<MatchResult> rows = jdbcTemplate.query(sql, (rs, rowNum) -> new MatchResult(
                rs.getString("posting_title"),
                rs.getInt("match_score"),
                fromJsonList(rs.getString("category_scores"), MatchResult.CategoryScore[].class),
                fromJsonObject(rs.getString("standard_scores"), MatchResult.StandardScores.class),
                fromJsonList(rs.getString("matched_skills"), String[].class),
                fromJsonList(rs.getString("missing_skills"), MatchResult.SkillGap[].class),
                fromJsonList(rs.getString("information_gaps"), String[].class),
                rs.getString("application_deadline"),
                fromJsonList(rs.getString("cover_letter_keywords"), String[].class),
                fromJsonList(rs.getString("interview_questions"), MatchResult.InterviewQuestion[].class),
                rs.getString("summary")
        ), id);
        return rows.stream().findFirst();
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception e) {
            throw new IllegalStateException("JSON 직렬화에 실패했습니다.", e);
        }
    }

    private <T> List<T> fromJsonList(String json, Class<T[]> arrayType) {
        try {
            return List.of(objectMapper.readValue(json, arrayType));
        } catch (Exception e) {
            throw new IllegalStateException("JSON 역직렬화에 실패했습니다.", e);
        }
    }

    private <T> T fromJsonObject(String json, Class<T> type) {
        if (json == null || json.isBlank() || "null".equals(json)) {
            return null;
        }
        try {
            return objectMapper.readValue(json, type);
        } catch (Exception e) {
            throw new IllegalStateException("JSON 역직렬화에 실패했습니다.", e);
        }
    }
}

package com.agentpayhub.service;

import com.agentpayhub.model.SentimentResponse;
import org.springframework.stereotype.Service;

@Service
public class SentimentService {

    public SentimentResponse analyze(String text) {
        String trimmed = text == null ? "" : text.trim().toLowerCase();
        double score = 0;
        if (trimmed.contains("love") || trimmed.contains("great")) {
            score = 0.9;
        } else if (trimmed.contains("hate") || trimmed.contains("bad")) {
            score = -0.7;
        }
        String label = score > 0.2 ? "positive" : score < -0.2 ? "negative" : "neutral";
        return new SentimentResponse(label, score);
    }
}

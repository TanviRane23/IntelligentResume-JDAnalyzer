package com.example.intelligentresume.exception;

/**
 * Thrown when an external AI service is disabled, not configured, times out,
 * or returns an invalid/erroneous response.
 */
public class AiServiceUnavailableException extends RuntimeException {

    public AiServiceUnavailableException(String message) {
        super(message);
    }

    public AiServiceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}

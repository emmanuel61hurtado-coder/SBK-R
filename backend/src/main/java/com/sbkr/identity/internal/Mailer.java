package com.sbkr.identity.internal;

/** Envío de correos de la cuenta. */
public interface Mailer {

    void send(String to, String subject, String body);
}

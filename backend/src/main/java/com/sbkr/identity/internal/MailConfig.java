package com.sbkr.identity.internal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

@Configuration
class MailConfig {

    private static final Logger log = LoggerFactory.getLogger(MailConfig.class);

    @Bean
    Mailer mailer(@Value("${sbkr.mail.mode}") String mode, @Value("${sbkr.mail.from}") String from,
            ObjectProvider<JavaMailSender> senders) {
        if ("log".equals(mode)) {
            log.warn("Correo en modo consola: solo para desarrollo, los códigos quedan en el registro.");
            return (to, subject, body) -> log.info("Correo para {} | {} | {}", to, subject, body);
        }
        JavaMailSender sender = senders.getIfAvailable();
        if (!"smtp".equals(mode) || sender == null) {
            throw new IllegalStateException("Configura spring.mail.host (SMTP) o usa el perfil dev.");
        }
        return (to, subject, body) -> {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            try {
                sender.send(message);
            } catch (RuntimeException e) {
                // La respuesta no cambia (no revela si la cuenta existe); el usuario puede pedir reenvío.
                log.error("No se pudo enviar un correo de cuenta", e);
            }
        };
    }
}

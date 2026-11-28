package com.sbkr.identity;

import java.util.UUID;

/** Lo único que otros módulos pueden pedir sobre las cuentas. */
public interface Accounts {

    /** Falla con 401 si la cuenta ya no existe y con 403 si el correo no está verificado. */
    void requireVerified(UUID userId);
}

package com.sbkr;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;

class ModulesTest {

    @Test
    void losModulosRespetanSusLimites() {
        ApplicationModules.of(SbkrApplication.class).verify();
    }
}

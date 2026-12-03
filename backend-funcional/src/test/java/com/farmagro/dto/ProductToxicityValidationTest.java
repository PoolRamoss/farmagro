package com.farmagro.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import com.farmagro.util.AppConstants;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProductToxicityValidationTest {

    private static final String TOXICITY_FIELD = "toxicityLevel";
    private static final String ORIGINAL_TOXICITY_PATTERN = "^(I|II|III|IV)$";
    private static final String DEFAULT_TOXICITY_CLASS = "IV";
    private static final List<String> WHO_CLASSES = List.of("I", "II", "III", "IV");
    // Close neighbours of the valid classes: blanks, lower case, padding, other numerals, digits and fragments.
    private static final List<String> REJECTED_VALUES = List.of(
            "", " ", "i", "ii", "iv", " I", "I ", "V", "VI", "IIII", "IIV", "1", "4", "I|II", "(I)", "Clase I");

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @BeforeAll
    static void createValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        validatorFactory.close();
    }

    @Test
    @DisplayName("The toxicity constants keep the WHO classes I to IV, the default IV and the original pattern")
    void toxicityConstantsShouldKeepTheirValues() {
        assertEquals(WHO_CLASSES, List.of(AppConstants.TOXICITY_CLASS_EXTREMELY_TOXIC,
                AppConstants.TOXICITY_CLASS_HIGHLY_TOXIC, AppConstants.TOXICITY_CLASS_MODERATELY_TOXIC,
                AppConstants.TOXICITY_CLASS_SLIGHTLY_TOXIC));
        assertEquals(DEFAULT_TOXICITY_CLASS, AppConstants.DEFAULT_TOXICITY_LEVEL);
        assertEquals(ORIGINAL_TOXICITY_PATTERN, AppConstants.TOXICITY_LEVEL_PATTERN);
    }

    @Test
    @DisplayName("Product validation accepts each of the four WHO toxicity classes")
    void validationShouldAcceptTheFourClasses() {
        for (String toxicityClass : WHO_CLASSES) {
            assertTrue(toxicityViolations(toxicityClass).isEmpty(), "class " + toxicityClass + " was rejected");
        }
    }

    @Test
    @DisplayName("Product validation rejects any other toxicity value")
    void validationShouldRejectAnyOtherValue() {
        for (String value : REJECTED_VALUES) {
            assertFalse(toxicityViolations(value).isEmpty(), "value '" + value + "' was accepted");
        }
    }

    // The pattern does not check absence: a product without toxicity level gets class IV elsewhere.
    @Test
    @DisplayName("A missing toxicity level is not rejected by the pattern, as before")
    void missingToxicityShouldNotBeRejectedByThePattern() {
        assertTrue(toxicityViolations(null).isEmpty());
    }

    private Set<ConstraintViolation<ProductDTO>> toxicityViolations(String toxicityLevel) {
        return validator.validateValue(ProductDTO.class, TOXICITY_FIELD, toxicityLevel);
    }
}

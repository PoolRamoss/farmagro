package com.farmagro.dto;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.lang.annotation.Annotation;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DtoFieldRulesTest {

    private static final String FILLER = "a";
    private static final int NO_MINIMUM = 0;
    private static final int ONE_CHARACTER = 1;
    private static final String DEFAULT_SIZE_MESSAGE = "{jakarta.validation.constraints.Size.message}";
    // Nine non-ASCII digits: both phone patterns accept only 0-9, whether written as \d or [0-9].
    private static final String ARABIC_INDIC_PHONE = "\u0669\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668";

    private static final List<SizeRule> SIZE_RULES = List.of(
            new SizeRule(DeliveryDTO.class, "reference", NO_MINIMUM, 150,
                    "La referencia no puede superar los 150 caracteres"),
            new SizeRule(DeliveryDTO.class, "deliveryAddress", NO_MINIMUM, 400,
                    "La dirección no puede superar los 400 caracteres"),
            new SizeRule(DeliveryDTO.class, "notes", NO_MINIMUM, 250, "Las notas no pueden superar los 250 caracteres"),
            new SizeRule(NewBatchDTO.class, "batchNumber", NO_MINIMUM, 50,
                    "El número del lote no puede superar los 50 caracteres"),
            new SizeRule(PersonDTO.class, "documentNumber", NO_MINIMUM, 12,
                    "El número de documento no puede superar los 12 caracteres"),
            new SizeRule(PersonDTO.class, "firstNames", NO_MINIMUM, 150,
                    "Los nombres no pueden superar los 150 caracteres"),
            new SizeRule(PersonDTO.class, "lastNames", NO_MINIMUM, 150,
                    "Los apellidos no pueden superar los 150 caracteres"),
            new SizeRule(PersonDTO.class, "email", NO_MINIMUM, 150, DEFAULT_SIZE_MESSAGE),
            new SizeRule(PersonDTO.class, "passwordHash", NO_MINIMUM, 255, DEFAULT_SIZE_MESSAGE),
            new SizeRule(ProductDTO.class, "name", NO_MINIMUM, 150,
                    "El nombre del producto no puede superar los 150 caracteres"),
            new SizeRule(ProductDTO.class, "brand", NO_MINIMUM, 150, "La marca no puede superar los 150 caracteres"),
            new SizeRule(ProductDTO.class, "sanitaryRegistration", NO_MINIMUM, 100,
                    "El registro sanitario no puede superar los 100 caracteres"),
            new SizeRule(ProductDTO.class, "description", 10, 300,
                    "La descripción debe tener entre 10 y 300 caracteres"),
            new SizeRule(ProductDTO.class, "activeIngredient", NO_MINIMUM, 200,
                    "El ingrediente activo no puede superar los 200 caracteres"),
            new SizeRule(ProductDTO.class, "imageUrl", NO_MINIMUM, 255,
                    "La URL de la imagen no puede superar los 255 caracteres"),
            new SizeRule(PurchaseDTO.class, "invoiceNumber", NO_MINIMUM, 50,
                    "El número de factura no puede superar los 50 caracteres"),
            new SizeRule(PurchaseDTO.class, "notes", NO_MINIMUM, 300, "Las notas no pueden superar los 300 caracteres"),
            new SizeRule(RegisterRequestDTO.class, "documentNumber", 4, 12,
                    "El número de documento debe tener entre 4 y 12 caracteres"),
            new SizeRule(RegisterRequestDTO.class, "firstNames", NO_MINIMUM, 150,
                    "Los nombres no pueden superar los 150 caracteres"),
            new SizeRule(RegisterRequestDTO.class, "lastNames", NO_MINIMUM, 150,
                    "Los apellidos no pueden superar los 150 caracteres"),
            new SizeRule(RegisterRequestDTO.class, "email", NO_MINIMUM, 150, DEFAULT_SIZE_MESSAGE),
            new SizeRule(RegisterRequestDTO.class, "password", 6, 50,
                    "La contraseña debe tener entre 6 y 50 caracteres"),
            new SizeRule(RegisterRequestDTO.class, "address", NO_MINIMUM, 250,
                    "La dirección no puede superar los 250 caracteres"),
            new SizeRule(SaleDTO.class, "notes", NO_MINIMUM, 200, "Las notas no pueden superar los 200 caracteres"),
            new SizeRule(SaleDeliveryDTO.class, "deliveryAddress", NO_MINIMUM, 400,
                    "La dirección no puede superar los 400 caracteres"),
            new SizeRule(SaleDeliveryDTO.class, "reference", NO_MINIMUM, 150,
                    "La referencia no puede superar los 150 caracteres"),
            new SizeRule(SupplierDTO.class, "documentNumber", NO_MINIMUM, 11,
                    "El número de documento no puede superar los 11 caracteres"),
            new SizeRule(SupplierDTO.class, "businessName", NO_MINIMUM, 150,
                    "La razón social no puede superar los 150 caracteres"),
            new SizeRule(SupplierDTO.class, "contactName", NO_MINIMUM, 200,
                    "El nombre de contacto no puede superar los 200 caracteres"),
            new SizeRule(SupplierDTO.class, "email", NO_MINIMUM, 150, DEFAULT_SIZE_MESSAGE),
            new SizeRule(SupplierDTO.class, "address", NO_MINIMUM, 150, DEFAULT_SIZE_MESSAGE));

    private static final List<PatternRule> PATTERN_RULES = List.of(
            new PatternRule(DeliveryDTO.class, "deliveryType", List.of("Delivery", "Courier"),
                    List.of("delivery", "Truck"),
                    "El tipo de entrega debe ser: Delivery, Pickup o Courier"),
            new PatternRule(DeliveryDTO.class, "status", List.of("ON_THE_WAY", "DELIVERED"), List.of("LOST", "PAID"),
                    "El estado debe ser: DELIVERED, PENDING, ON_THE_WAY o CANCELLED"),
            new PatternRule(PersonDTO.class, "documentType", List.of("DNI", "RUC"), List.of("dni", "PASSPORT"),
                    "El tipo de documento debe ser DNI, CE, RUC o PAS"),
            new PatternRule(PersonDTO.class, "phone", List.of("987654321"),
                    List.of("98765432", "9876543210", "98765432a", ARABIC_INDIC_PHONE),
                    "El teléfono debe tener 9 dígitos numéricos"),
            new PatternRule(RegisterRequestDTO.class, "documentType", List.of("CE", "DNI"), List.of("ce", "LE"),
                    "El tipo de documento debe ser DNI, CE, RUC o PAS"),
            new PatternRule(RegisterRequestDTO.class, "phone", List.of("912345678"), List.of("91234567", "912 345 678"),
                    "El teléfono debe tener 9 dígitos numéricos"),
            new PatternRule(SupplierDTO.class, "documentType", List.of("RUC", "CE"), List.of("ruc", "LE"),
                    "El tipo de documento debe ser RUC, DNI o CE"),
            new PatternRule(SupplierDTO.class, "phone", List.of("912345678"),
                    List.of("91234567", "91234567a", "+51912345678", ARABIC_INDIC_PHONE),
                    "El teléfono debe tener exactamente 9 dígitos"),
            new PatternRule(SaleDTO.class, "invoiceNumber", List.of("B001-0521", "F1-1"),
                    List.of("B001-123456789", "B001521", "BOLETA1-1"),
                    "El número de comprobante debe tener formato de serie y correlativo (ej: B001-0521 o F001-0001)"),
            new PatternRule(SaleDTO.class, "voucherType", List.of("INVOICE", "RECEIPT"), List.of("invoice", "TICKET"),
                    "El tipo de comprobante debe ser RECEIPT o INVOICE"),
            new PatternRule(SaleDTO.class, "paymentMethod", List.of("Transfer"), List.of("transfer", "Card"),
                    "El método de pago debe ser Cash, Transfer, Yape o Plin"),
            new PatternRule(SaleDTO.class, "status", List.of("PENDING", "CANCELLED"), List.of("DELIVERED", "paid"),
                    "El estado debe ser PAID, PENDING o CANCELLED"),
            new PatternRule(SaleDTO.class, "salesChannel", List.of("WhatsApp", "Other"), List.of("Email", "web"),
                    "El canal debe ser Store, WhatsApp, Web, Phone u Other"),
            new PatternRule(PurchaseDTO.class, "status", List.of("PAID", "PENDING"), List.of("PAYED", "ON_THE_WAY"),
                    "El estado debe ser: PAID, PENDING o CANCELLED"),
            new PatternRule(SaleDeliveryDTO.class, "deliveryType", List.of("Delivery"), List.of("Courier", "delivery"),
                    "El tipo de entrega del pedido debe ser Delivery o Pickup"));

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
    @DisplayName("Text fields accept their limit length, reject one more character and keep their messages")
    void textFieldsShouldKeepTheirLengthLimits() {
        for (SizeRule rule : SIZE_RULES) {
            assertLength(rule, rule.max(), List.of());
            assertLength(rule, rule.max() + ONE_CHARACTER, List.of(rule.message()));
            if (rule.min() > NO_MINIMUM) {
                assertLength(rule, rule.min(), List.of());
                assertLength(rule, rule.min() - ONE_CHARACTER, List.of(rule.message()));
            }
        }
    }

    @Test
    @DisplayName("Coded fields accept the same values as before and reject the rest with the same message")
    void codedFieldsShouldKeepTheirPatterns() {
        for (PatternRule rule : PATTERN_RULES) {
            String label = rule.type().getSimpleName() + "." + rule.field();
            for (String value : rule.accepted()) {
                assertEquals(List.of(), messages(rule.type(), rule.field(), value, Pattern.class), label + " " + value);
            }
            for (String value : rule.rejected()) {
                assertEquals(List.of(rule.message()), messages(rule.type(), rule.field(), value, Pattern.class),
                        label + " " + value);
            }
        }
    }

    private static void assertLength(SizeRule rule, int length, List<String> expected) {
        String label = rule.type().getSimpleName() + "." + rule.field() + " " + length;
        assertEquals(expected, messages(rule.type(), rule.field(), FILLER.repeat(length), Size.class), label);
    }

    private static List<String> messages(Class<?> type, String field, String value,
                                         Class<? extends Annotation> constraint) {
        return validator.validateValue(type, field, value).stream()
                .filter(violation -> isConstraint(violation, constraint))
                .map(ConstraintViolation::getMessageTemplate)
                .toList();
    }

    private static boolean isConstraint(ConstraintViolation<?> violation, Class<? extends Annotation> constraint) {
        return violation.getConstraintDescriptor().getAnnotation().annotationType().equals(constraint);
    }

    private record SizeRule(Class<?> type, String field, int min, int max, String message) {
    }

    private record PatternRule(Class<?> type, String field, List<String> accepted, List<String> rejected,
                               String message) {
    }
}

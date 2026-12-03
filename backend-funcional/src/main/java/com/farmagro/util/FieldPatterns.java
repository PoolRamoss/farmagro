package com.farmagro.util;

public final class FieldPatterns {

    public static final String PERSON_DOCUMENT_TYPE = "^(" + AppConstants.DOCUMENT_TYPE_DNI + "|"
            + AppConstants.DOCUMENT_TYPE_CE + "|" + AppConstants.DOCUMENT_TYPE_RUC + "|"
            + AppConstants.DOCUMENT_TYPE_PASSPORT + ")$";
    public static final String SUPPLIER_DOCUMENT_TYPE = "^(" + AppConstants.DOCUMENT_TYPE_RUC + "|"
            + AppConstants.DOCUMENT_TYPE_DNI + "|" + AppConstants.DOCUMENT_TYPE_CE + ")$";
    public static final int PHONE_DIGITS = 9;
    public static final int MIN_INVOICE_SERIES_LENGTH = 2;
    public static final int MAX_INVOICE_SERIES_LENGTH = 5;
    public static final int MAX_INVOICE_CORRELATIVE_DIGITS = 8;
    public static final String PHONE = "^[0-9]{" + PHONE_DIGITS + "}$";
    public static final String SALE_INVOICE_NUMBER = "^[A-Za-z0-9]{" + MIN_INVOICE_SERIES_LENGTH + ","
            + MAX_INVOICE_SERIES_LENGTH + "}-[0-9]{1," + MAX_INVOICE_CORRELATIVE_DIGITS + "}$";
    public static final String VOUCHER_TYPE = "^(" + AppConstants.VOUCHER_RECEIPT + "|"
            + AppConstants.VOUCHER_INVOICE + ")$";
    public static final String PAYMENT_METHOD = "^(Cash|Transfer|Yape|Plin)$";
    public static final String TRANSACTION_STATUS = "^(" + AppConstants.STATUS_PAID + "|"
            + AppConstants.STATUS_PENDING + "|" + AppConstants.STATUS_CANCELLED + ")$";
    public static final String SALES_CHANNEL = "^(Store|WhatsApp|Web|Phone|Other)$";
    public static final String DELIVERY_TYPE = "^(" + AppConstants.DELIVERY_TYPE_DELIVERY + "|Pickup|Courier)$";
    public static final String ORDER_DELIVERY_TYPE = "^(" + AppConstants.DELIVERY_TYPE_DELIVERY + "|Pickup)$";
    public static final String DELIVERY_STATUS = "^(" + AppConstants.STATUS_DELIVERED + "|"
            + AppConstants.STATUS_PENDING + "|" + AppConstants.STATUS_ON_THE_WAY + "|"
            + AppConstants.STATUS_CANCELLED + ")$";

    private FieldPatterns() {
    }
}

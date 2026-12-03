package com.farmagro.service.impl;

// Column layout shared by the person export, its import template and the import parser.
final class PersonColumns {

    static final int ID = 0;
    static final int DOCUMENT_TYPE = 1;
    static final int DOCUMENT_NUMBER = 2;
    static final int FIRST_NAMES = 3;
    static final int LAST_NAMES = 4;
    static final int PHONE = 5;
    static final int EMAIL = 6;
    static final int ROLE = 7;
    static final int ADDRESS = 8;
    static final int GEOGRAPHIC_LOCATION = 9;
    static final int INITIAL_PASSWORD = 10;
    static final int COUNT = 11;

    // The export writes this text instead of the password; an imported row that keeps it gets the default password.
    static final String MASKED_PASSWORD = "******";

    private PersonColumns() {
    }
}

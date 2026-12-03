package com.farmagro.util;

import java.util.function.Consumer;

// null means "keep the stored value", so clients clear an optional text field with an empty string.
public final class PartialUpdate {

    private PartialUpdate() {
        throw new UnsupportedOperationException("Utility class cannot be instantiated");
    }

    public static <T> void setIfPresent(T value, Consumer<T> setter) {
        if (value != null) {
            setter.accept(value);
        }
    }
}

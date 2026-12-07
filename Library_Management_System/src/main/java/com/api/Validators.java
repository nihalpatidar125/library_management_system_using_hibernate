package com.api;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.util.Calendar;

/**
 * The same validation rules the console classes use (AddStudents, AddBooks,
 * IssuedBooks, ReturnBooks, Update*), applied to JSON sent by the web UI.
 */
final class Validators {
    private Validators() {
    }

    // ---- reading values from the request body ----
    static String str(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return (e == null || e.isJsonNull()) ? "" : e.getAsString().trim();
    }

    static int integer(JsonObject o, String key, String label) {
        String v = str(o, key);
        if (!v.matches("-?\\d+")) {
            throw ApiException.badRequest(label + " must be a whole number.");
        }
        try {
            return Integer.parseInt(v);
        } catch (NumberFormatException ex) {
            throw ApiException.badRequest(label + " is too large.");
        }
    }

    static double decimal(JsonObject o, String key, String label) {
        try {
            return Double.parseDouble(str(o, key));
        } catch (NumberFormatException ex) {
            throw ApiException.badRequest(label + " must be a number.");
        }
    }

    static <E extends Enum<E>> E enumValue(Class<E> type, JsonObject o, String key, String label) {
        try {
            return Enum.valueOf(type, str(o, key));
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Invalid " + label + ".");
        }
    }

    // ---- student rules ----
    static String studentId(String v) {
        if (!v.matches("K\\d{5}")) {
            throw ApiException.badRequest("Invalid Student Id! Student Id must start with capital 'K' followed by 5 digits.");
        }
        return v;
    }

    static String studentName(String v) {
        if (v.isEmpty() || !v.matches("[a-zA-Z ]+")) {
            throw ApiException.badRequest("Invalid Student Name! Use only alphabets and spaces.");
        }
        return v;
    }

    static String mobile(String v) {
        if (!v.matches("\\d{10}")) {
            throw ApiException.badRequest("Invalid Mobile Number! It must be exactly 10 digits.");
        }
        return v;
    }

    static String email(String v) {
        if (v.isEmpty() || !v.endsWith("@gmail.com") || v.length() <= "@gmail.com".length()) {
            throw ApiException.badRequest("Invalid Email Id! Email Id must end with '@gmail.com'.");
        }
        return v;
    }

    static String address(String v) {
        if (!v.matches("[a-zA-Z0-9,() ]+")) {
            throw ApiException.badRequest("Invalid Address! Use letters, numbers, spaces, commas and brackets only.");
        }
        return v;
    }

    // ---- book rules ----
    static String bookId(String v) {
        if (!v.matches("B\\d{3}")) {
            throw ApiException.badRequest("Invalid Book Id! Book Id must start with capital 'B' followed by 3 digits.");
        }
        return v;
    }

    static String bookTitle(String v) {
        if (v.isEmpty() || !v.matches("[a-zA-Z ]+")) {
            throw ApiException.badRequest("Invalid Book Title! Use only alphabets and spaces.");
        }
        return v;
    }

    static String authorName(String v) {
        if (v.isEmpty() || !v.matches("[a-zA-Z, ]+")) {
            throw ApiException.badRequest("Invalid Author Name! Use only alphabets, spaces and commas.");
        }
        return v;
    }

    static String isbn(String v) {
        if (!v.matches("\\d{13}")) {
            throw ApiException.badRequest("Invalid ISBN! It must be a 13-digit number.");
        }
        return v;
    }

    static String publisher(String v) {
        if (v.isEmpty() || !v.matches("[a-zA-Z ]+")) {
            throw ApiException.badRequest("Invalid Publisher Name! Use only alphabets and spaces.");
        }
        return v;
    }

    static int publishYear(int y) {
        if (String.valueOf(y).length() != 4 || y > Calendar.getInstance().get(Calendar.YEAR)) {
            throw ApiException.badRequest("Invalid Publish Year! Use a 4-digit year that is not in the future.");
        }
        return y;
    }

    static double price(double p) {
        if (!(p > 0)) {
            throw ApiException.badRequest("Invalid Book Price! Price must be more than zero.");
        }
        return p;
    }

    static void copies(int total, int available) {
        if (total <= 0) {
            throw ApiException.badRequest("Invalid Total Copies! It must be more than zero.");
        }
        if (available < 0 || available > total) {
            throw ApiException.badRequest("Invalid Available Copies! It must be between 0 and the total copies.");
        }
    }

    // ---- circulation rules ----
    static String issuedId(String v) {
        if (!v.matches("I\\d{3}")) {
            throw ApiException.badRequest("Invalid Issued Id! Issued Id must start with capital 'I' followed by 3 digits.");
        }
        return v;
    }

    static String returnId(String v) {
        if (!v.matches("R\\d{3}")) {
            throw ApiException.badRequest("Invalid Return Id! Return Id must start with capital 'R' followed by 3 digits.");
        }
        return v;
    }

    static int quantity(int n) {
        if (n <= 0) {
            throw ApiException.badRequest("Number of books must be more than zero.");
        }
        return n;
    }
}

package com.api;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import org.hibernate.SessionFactory;
import org.hibernate.cfg.Configuration;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Web server for the Library Desk frontend.
 *
 * Start it with:   mvn compile exec:java
 * Then open:       http://localhost:8080
 *
 * It uses the same library.cfg.xml / Hibernate entities as the console program,
 * exposes a small JSON API under /api, and serves the ../frontend folder.
 */
public class ApiServer {
    private static final Gson GSON = new GsonBuilder()
            // dates travel as yyyy-MM-dd (the entities use @Temporal(DATE))
            .registerTypeHierarchyAdapter(Date.class, (com.google.gson.JsonSerializer<Date>) (d, t, c) ->
                    new JsonPrimitive(new SimpleDateFormat("yyyy-MM-dd").format(d)))
            .create();

    private static LibraryService service;
    private static Path frontendDir;

    public static void main(String[] args) throws Exception {
        int port = Integer.parseInt(System.getProperty("port", System.getenv().getOrDefault("PORT", "8080")));

        System.out.println("Connecting to database through Hibernate...");
        Configuration cfg = new Configuration();

        cfg.configure(System.getProperty("hibernate.cfg", "library.cfg.xml"));


        String dbUrl = System.getenv("DB_URL");
        if (dbUrl != null) {
            cfg.setProperty("hibernate.connection.url", dbUrl);
            cfg.setProperty("hibernate.connection.username", System.getenv("DB_USER"));
            cfg.setProperty("hibernate.connection.password", System.getenv("DB_PASSWORD"));
        }




        SessionFactory factory = cfg.buildSessionFactory();
        service = new LibraryService(factory);

        frontendDir = findFrontend();

        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/api/", ApiServer::handleApi);
        server.createContext("/", ApiServer::handleStatic);
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.start();

        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(0);
            factory.close();
        }));

        System.out.println();
        System.out.println("===== LIBRARY MANAGEMENT SYSTEM (web) =====");
        System.out.println("Open in your browser:  http://localhost:" + port);
        System.out.println(frontendDir == null
                ? "Frontend folder not found - only the API is available. Use -Dfrontend.dir=<path>."
                : "Serving frontend from: " + frontendDir.toAbsolutePath().normalize());
        System.out.println("Press Ctrl+C to stop.");
    }

    private static Path findFrontend() {
        String[] candidates = {System.getProperty("frontend.dir"), "../frontend", "frontend", "../../frontend"};
        for (String c : candidates) {
            if (c == null) {
                continue;
            }
            Path p = Paths.get(c);
            if (Files.isRegularFile(p.resolve("index.html"))) {
                return p;
            }
        }
        return null;
    }

    // ================= API =================
    private static void handleApi(HttpExchange ex) throws IOException {
        ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");
        try {
            if ("OPTIONS".equals(ex.getRequestMethod())) {
                send(ex, 204, null);
                return;
            }
            String[] p = ex.getRequestURI().getPath().replaceAll("^/api/?", "").split("/");
            String method = ex.getRequestMethod();
            String resource = p[0];
            String id = p.length > 1 ? p[1] : null;

            Object result;
            int status = 200;
            if ("ping".equals(resource) && "GET".equals(method)) {
                result = mapOf("ok", true);
            } else if ("all".equals(resource) && "GET".equals(method)) {
                result = service.everything();
            } else if ("students".equals(resource)) {
                if ("GET".equals(method) && id == null) {
                    result = service.students();
                } else if ("POST".equals(method) && id == null) {
                    result = service.addStudent(body(ex));
                    status = 201;
                } else if ("PUT".equals(method) && id != null) {
                    result = service.updateStudent(id, body(ex));
                } else {
                    throw new ApiException(405, "Method not allowed.");
                }
            } else if ("books".equals(resource)) {
                if ("GET".equals(method) && id == null) {
                    result = service.books();
                } else if ("POST".equals(method) && id == null) {
                    result = service.addBook(body(ex));
                    status = 201;
                } else if ("PUT".equals(method) && id != null) {
                    result = service.updateBook(id, body(ex));
                } else {
                    throw new ApiException(405, "Method not allowed.");
                }
            } else if ("issues".equals(resource)) {
                if ("GET".equals(method) && id == null) {
                    result = service.issues();
                } else if ("POST".equals(method) && id == null) {
                    result = service.issueBook(body(ex));
                    status = 201;
                } else {
                    throw new ApiException(405, "Method not allowed.");
                }
            } else if ("returns".equals(resource)) {
                if ("GET".equals(method) && id == null) {
                    result = service.returns();
                } else if ("POST".equals(method) && id == null) {
                    result = service.returnBook(body(ex));
                    status = 201;
                } else {
                    throw new ApiException(405, "Method not allowed.");
                }
            } else {
                throw ApiException.notFound("Unknown API route.");
            }
            sendJson(ex, status, result);
        } catch (ApiException e) {
            sendJson(ex, e.getStatus(), mapOf("error", e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            Throwable root = e;
            while (root.getCause() != null) {
                root = root.getCause();
            }
            sendJson(ex, 500, mapOf("error", "Server error: " + root.getMessage()));
        }
    }

    private static JsonObject body(HttpExchange ex) throws IOException {
        String text = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        try {
            JsonElement el = JsonParser.parseString(text);
            if (!el.isJsonObject()) {
                throw ApiException.badRequest("Request body must be a JSON object.");
            }
            return el.getAsJsonObject();
        } catch (JsonParseException e) {
            throw ApiException.badRequest("Request body is not valid JSON.");
        }
    }

    private static Map<String, Object> mapOf(String k, Object v) {
        Map<String, Object> m = new HashMap<>();
        m.put(k, v);
        return m;
    }

    private static void sendJson(HttpExchange ex, int status, Object payload) throws IOException {
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        send(ex, status, GSON.toJson(payload).getBytes(StandardCharsets.UTF_8));
    }

    private static void send(HttpExchange ex, int status, byte[] bytes) throws IOException {
        if (bytes == null || bytes.length == 0) {
            ex.sendResponseHeaders(status, -1);
            ex.close();
            return;
        }
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    // ================= static frontend =================
    private static void handleStatic(HttpExchange ex) throws IOException {
        if (frontendDir == null) {
            send(ex, 404, "Frontend folder not found.".getBytes(StandardCharsets.UTF_8));
            return;
        }
        String path = ex.getRequestURI().getPath();
        if (path.equals("/")) {
            path = "/index.html";
        }
        Path root = frontendDir.toAbsolutePath().normalize();
        Path file = root.resolve(path.substring(1)).normalize();
        if (!file.startsWith(root) || !Files.isRegularFile(file)) {
            send(ex, 404, "Not found".getBytes(StandardCharsets.UTF_8));
            return;
        }
        ex.getResponseHeaders().set("Content-Type", contentType(file.getFileName().toString()));
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        send(ex, 200, Files.readAllBytes(file));
    }

    private static String contentType(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".html")) return "text/html; charset=utf-8";
        if (n.endsWith(".css")) return "text/css; charset=utf-8";
        if (n.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (n.endsWith(".json")) return "application/json; charset=utf-8";
        if (n.endsWith(".svg")) return "image/svg+xml";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }
}

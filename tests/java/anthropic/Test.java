import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.util.List;

public class Test {
    static String path;
    static String headers;
    static String sent;

    public static void main(String[] args) throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            path = exchange.getRequestURI().toString();
            headers = exchange.getRequestHeaders().entrySet().toString().toLowerCase();
            sent = new String(exchange.getRequestBody().readAllBytes());
            var bytes = """
                    {"content":[{"type":"text","text":"hi"}]}""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var url = "http://127.0.0.1:" + server.getAddress().getPort();
            var client = new AnthropicClient(HttpClient.newHttpClient(), url, "secret", "m");
            var answer = client.complete(List.of(new ChatMessage("system", "brief"), new ChatMessage("user", "hello")));
            check(answer.equals("hi") && path.equals("/v1/messages") && headers.contains("secret"));
            check(sent.contains("\"system\":\"brief\"") && !sent.contains("\"role\":\"system\""));
        } finally {
            server.stop(0);
        }
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError(path + " " + headers + " " + sent);
        }
    }
}

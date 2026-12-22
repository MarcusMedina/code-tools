import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;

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
                    2""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var url = "http://127.0.0.1:" + server.getAddress().getPort();
            var client = new WolframAlphaClient(HttpClient.newHttpClient(), url, "my id");
            check(client.ask("1+1 & more").equals("2"));
            check(path.equals("/api/v1/llm-api?appid=my+id&input=1%2B1+%26+more"));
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

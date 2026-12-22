import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;

public class Test {
    static String path;
    static String headers;
    static int calls;

    public static void main(String[] args) throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            calls++;
            path = exchange.getRequestURI().toString();
            headers = exchange.getRequestHeaders().entrySet().toString().toLowerCase();
            var bytes = """
                    {"base":"EUR","quote":"SEK","rate":11.0123}""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var client = new ExchangeRateClient(HttpClient.newHttpClient(), "http://127.0.0.1:" + server.getAddress().getPort());
            check(client.rate("EUR", "SEK").toString().equals("11.0123"));
            check(path.equals("/v2/rate/EUR/SEK"));
        } finally {
            server.stop(0);
        }
    }

    static void check(boolean ok) {
        if (!ok) {
            throw new AssertionError(path + " " + headers);
        }
    }
}

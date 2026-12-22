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
                    {"current":{"temperature_2m":-1.5,"wind_speed_10m":12.3}}""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var client = new WeatherClient(HttpClient.newHttpClient(), "http://127.0.0.1:" + server.getAddress().getPort());
            check(client.current(57.49, 12.08).equals(new Weather(-1.5, 12.3)));
            check(path.equals("/v1/forecast?latitude=57.49&longitude=12.08&current=temperature_2m,wind_speed_10m"));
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

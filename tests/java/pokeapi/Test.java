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
                    {"id":25,"name":"pikachu","height":4,"weight":60}""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var client = new PokemonClient(HttpClient.newHttpClient(), "http://127.0.0.1:" + server.getAddress().getPort());
            var first = client.pokemon("Pikachu");
            check(first.equals(new Pokemon(25, "pikachu", 4, 60)));
            check(client.pokemon("pikachu").equals(first) && calls == 1);
            check(path.equals("/api/v2/pokemon/pikachu"));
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

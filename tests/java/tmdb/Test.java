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
                    {"results":[{"id":1,"title":"Alien","release_date":"1979-05-25"},{"id":2,"title":"Untitled"}]}""".getBytes();
            exchange.sendResponseHeaders(200, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
        server.start();
        try {
            var client = new MovieClient(HttpClient.newHttpClient(), "secret", "http://127.0.0.1:" + server.getAddress().getPort());
            var movies = client.search("Alien & co");
            check(movies.size() == 2 && movies.get(0).title().equals("Alien") && movies.get(1).releaseDate().isEmpty());
            check(headers.contains("bearer secret"));
            check(path.equals("/3/search/movie?query=Alien%20%26%20co"));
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

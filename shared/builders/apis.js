// Small typed clients for free public APIs. The base address is injected so tests can point at a fake server.
import { csharpFile, javaFile } from './common.js';

const JACKSON = '// Needs com.fasterxml.jackson.core:jackson-databind.';

function csharp(api) {
  const key = api.env ? ', string token' : '';
  const files = [csharpFile(api.name, `using System.Text.Json;
${api.note ? `\n// ${api.note}` : ''}
public sealed class ${api.name}
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
${api.env ? '    private readonly string _token;\n' : ''}${api.cs.fields ?? ''}
    public ${api.name}(HttpClient http${key}, string baseUrl = "${api.url}")
    {
        _http = http;
        _baseUrl = baseUrl;
${api.env ? '        _token = token;\n' : ''}    }

${api.cs.method}

    private async Task<JsonDocument> GetAsync(string path, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, _baseUrl + path);
        request.Headers.Add("User-Agent", "code-tools-example");
${api.env ? '        request.Headers.Add("Authorization", $"Bearer {_token}");\n' : ''}        using var response = await _http.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync(cancellationToken));
    }
}
`)];
  if (api.cs.record) files.push(csharpFile(api.cs.record[0], api.cs.record[1]));
  const setup = api.env
    ? `var token = Environment.GetEnvironmentVariable("${api.env}")\n    ?? throw new InvalidOperationException("Set ${api.env}");\n`
    : '';
  files.push(csharpFile('Program', `using var http = new HttpClient();
${setup}var client = new ${api.name}(http${api.env ? ', token' : ''});
${api.cs.use}
`));
  return files;
}

function java(api) {
  const files = [javaFile(api.name, `${JACKSON}
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
${api.java.imports ?? ''}
${api.note ? `/** ${api.note} */\n` : ''}public class ${api.name} {
    private final HttpClient http;
    private final ObjectMapper json = new ObjectMapper();
    private final String baseUrl;
${api.env ? '    private final String token;\n' : ''}${api.java.fields ?? ''}
    public ${api.name}(HttpClient http, ${api.env ? 'String token, ' : ''}String baseUrl) {
        this.http = http;
        this.baseUrl = baseUrl;
${api.env ? '        this.token = token;\n' : ''}    }

${api.java.method}

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private JsonNode get(String path) throws IOException, InterruptedException {
        var request = HttpRequest.newBuilder(URI.create(this.baseUrl + path))
                .header("User-Agent", "code-tools-example")
${api.env ? '                .header("Authorization", "Bearer " + this.token)\n' : ''}                .build();
        var response = this.http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2) {
            throw new IOException(response.statusCode() + ": " + response.body());
        }
        return this.json.readTree(response.body());
    }
}
`)];
  if (api.java.record) files.push(javaFile(api.java.record[0], api.java.record[1]));
  files.push(javaFile('Example', `import java.net.http.HttpClient;

public class Example {
    public static void main(String[] args) throws Exception {
        var client = new ${api.name}(HttpClient.newHttpClient(), ${api.env ? `System.getenv("${api.env}"), ` : ''}"${api.url}");
        ${api.java.use}
    }
}
`));
  return files;
}

const client = api => ({ fields: [], generate: language => (language === 'java' ? java(api) : csharp(api)) });

export const apis = {
  'cat-facts': client({
    name: 'CatFactClient', url: 'https://catfact.ninja',
    cs: {
      method: `    public async Task<string> RandomFactAsync(CancellationToken cancellationToken = default)
    {
        using var json = await GetAsync("/fact", cancellationToken);
        return json.RootElement.GetProperty("fact").GetString() ?? "";
    }`,
      use: 'Console.WriteLine(await client.RandomFactAsync());'
    },
    java: {
      method: `    public String randomFact() throws IOException, InterruptedException {
        return get("/fact").path("fact").asText();
    }`,
      use: 'System.out.println(client.randomFact());'
    }
  }),
  'dog-images': client({
    name: 'DogImageClient', url: 'https://dog.ceo',
    cs: {
      method: `    public async Task<Uri> RandomImageAsync(CancellationToken cancellationToken = default)
    {
        using var json = await GetAsync("/api/breeds/image/random", cancellationToken);
        return new Uri(json.RootElement.GetProperty("message").GetString()!);
    }`,
      use: 'Console.WriteLine(await client.RandomImageAsync());'
    },
    java: {
      method: `    public URI randomImage() throws IOException, InterruptedException {
        return URI.create(get("/api/breeds/image/random").path("message").asText());
    }`,
      use: 'System.out.println(client.randomImage());'
    }
  }),
  'open-meteo': client({
    name: 'WeatherClient', url: 'https://api.open-meteo.com',
    note: 'Weather data by Open-Meteo.com (CC BY 4.0). The free API is for non-commercial use.',
    cs: {
      record: ['Weather', 'public record Weather(double Temperature, double WindSpeed);\n'],
      method: `    public async Task<Weather> CurrentAsync(double latitude, double longitude, CancellationToken cancellationToken = default)
    {
        // Invariant: a Swedish machine would otherwise write 57,49 and break the address.
        var path = FormattableString.Invariant(
            $"/v1/forecast?latitude={latitude}&longitude={longitude}&current=temperature_2m,wind_speed_10m");
        using var json = await GetAsync(path, cancellationToken);
        var current = json.RootElement.GetProperty("current");
        return new Weather(current.GetProperty("temperature_2m").GetDouble(), current.GetProperty("wind_speed_10m").GetDouble());
    }`,
      use: 'Console.WriteLine(await client.CurrentAsync(57.49, 12.08));'
    },
    java: {
      record: ['Weather', 'public record Weather(double temperature, double windSpeed) {\n}\n'],
      method: `    public Weather current(double latitude, double longitude) throws IOException, InterruptedException {
        var current = get("/v1/forecast?latitude=" + latitude + "&longitude=" + longitude
                + "&current=temperature_2m,wind_speed_10m").path("current");
        return new Weather(current.path("temperature_2m").asDouble(), current.path("wind_speed_10m").asDouble());
    }`,
      use: 'System.out.println(client.current(57.49, 12.08));'
    }
  }),
  frankfurter: client({
    name: 'ExchangeRateClient', url: 'https://api.frankfurter.dev',
    cs: {
      method: `    public async Task<decimal> RateAsync(string from, string to, CancellationToken cancellationToken = default)
    {
        var path = $"/v2/rate/{Uri.EscapeDataString(from)}/{Uri.EscapeDataString(to)}";
        using var json = await GetAsync(path, cancellationToken);
        return json.RootElement.GetProperty("rate").GetDecimal(); // decimal, never double, for money
    }`,
      use: 'Console.WriteLine(await client.RateAsync("EUR", "SEK"));'
    },
    java: {
      imports: 'import java.math.BigDecimal;\n',
      method: `    public BigDecimal rate(String from, String to) throws IOException, InterruptedException {
        // BigDecimal, never double, for money.
        return get("/v2/rate/" + encode(from) + "/" + encode(to)).path("rate").decimalValue();
    }`,
      use: 'System.out.println(client.rate("EUR", "SEK"));'
    }
  }),
  pokeapi: client({
    name: 'PokemonClient', url: 'https://pokeapi.co',
    note: 'PokeAPI asks every client to cache what it has fetched.',
    cs: {
      record: ['Pokemon', '/// <summary>Height in decimetres, weight in hectograms.</summary>\npublic record Pokemon(int Id, string Name, int Height, int Weight);\n'],
      fields: '    private readonly Dictionary<string, Pokemon> _cache = new(StringComparer.OrdinalIgnoreCase);\n',
      method: `    public async Task<Pokemon> GetPokemonAsync(string name, CancellationToken cancellationToken = default)
    {
        if (_cache.TryGetValue(name, out var cached)) return cached;
        using var json = await GetAsync($"/api/v2/pokemon/{Uri.EscapeDataString(name.ToLowerInvariant())}", cancellationToken);
        var root = json.RootElement;
        return _cache[name] = new Pokemon(root.GetProperty("id").GetInt32(), root.GetProperty("name").GetString()!,
            root.GetProperty("height").GetInt32(), root.GetProperty("weight").GetInt32());
    }`,
      use: 'Console.WriteLine(await client.GetPokemonAsync("pikachu"));'
    },
    java: {
      record: ['Pokemon', '/** Height in decimetres, weight in hectograms. */\npublic record Pokemon(int id, String name, int height, int weight) {\n}\n'],
      imports: 'import java.util.HashMap;\nimport java.util.Locale;\nimport java.util.Map;\n',
      fields: '    private final Map<String, Pokemon> cache = new HashMap<>();\n',
      method: `    public Pokemon pokemon(String name) throws IOException, InterruptedException {
        var key = name.toLowerCase(Locale.ROOT);
        var cached = this.cache.get(key);
        if (cached != null) {
            return cached;
        }
        var root = get("/api/v2/pokemon/" + encode(key));
        var pokemon = new Pokemon(root.path("id").asInt(), root.path("name").asText(),
                root.path("height").asInt(), root.path("weight").asInt());
        this.cache.put(key, pokemon);
        return pokemon;
    }`,
      use: 'System.out.println(client.pokemon("pikachu"));'
    }
  }),
  tmdb: client({
    name: 'MovieClient', url: 'https://api.themoviedb.org', env: 'TMDB_ACCESS_TOKEN',
    note: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    cs: {
      record: ['Movie', 'public record Movie(int Id, string Title, string ReleaseDate);\n'],
      method: `    public async Task<IReadOnlyList<Movie>> SearchAsync(string title, CancellationToken cancellationToken = default)
    {
        using var json = await GetAsync($"/3/search/movie?query={Uri.EscapeDataString(title)}", cancellationToken);
        return json.RootElement.GetProperty("results").EnumerateArray()
            .Select(m => new Movie(m.GetProperty("id").GetInt32(), m.GetProperty("title").GetString()!,
                m.TryGetProperty("release_date", out var date) ? date.GetString() ?? "" : ""))
            .ToList();
    }`,
      use: `foreach (var movie in await client.SearchAsync("Alien")) Console.WriteLine(movie);
Console.WriteLine("This product uses the TMDB API but is not endorsed or certified by TMDB.");`
    },
    java: {
      record: ['Movie', 'public record Movie(int id, String title, String releaseDate) {\n}\n'],
      imports: 'import java.util.ArrayList;\nimport java.util.List;\n',
      method: `    public List<Movie> search(String title) throws IOException, InterruptedException {
        var movies = new ArrayList<Movie>();
        for (var movie : get("/3/search/movie?query=" + encode(title)).path("results")) {
            movies.add(new Movie(movie.path("id").asInt(), movie.path("title").asText(),
                    movie.path("release_date").asText("")));
        }
        return movies;
    }`,
      use: `client.search("Alien").forEach(System.out::println);
        System.out.println("This product uses the TMDB API but is not endorsed or certified by TMDB.");`
    }
  })
};

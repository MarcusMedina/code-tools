// Chat clients and Wolfram|Alpha. Keys are read from environment variables in the generated code.
import { InputError, csharpFile, javaFile } from './common.js';

// Providers that speak the OpenAI chat completions format: only address, key and model differ.
export const PROVIDERS = {
  openai: { url: 'https://api.openai.com/v1', env: 'OPENAI_API_KEY', model: 'gpt-6.2-sol' },
  onemin: { url: 'https://api.1min.ai/openai/v1', env: 'ONEMIN_API_KEY', model: 'gpt-4.1-mini' },
  ollama: { url: 'http://localhost:11434/v1', env: '', model: 'llama3.2' },
  lmstudio: { url: 'http://localhost:1234/v1', env: '', model: 'local-model' },
  llamacpp: { url: 'http://localhost:8080/v1', env: '', model: 'local-model' },
  'docker-model-runner': { url: 'http://localhost:12434/engines/v1', env: '', model: 'ai/smollm2' }
};

function modelName(text) {
  const model = text.trim();
  if (!/^[\w.:/-]+$/.test(model)) throw new InputError('name', model);
  return model;
}

const JACKSON = '// Needs com.fasterxml.jackson.core:jackson-databind.';

const csharpShared = [
  csharpFile('ChatMessage', 'public record ChatMessage(string Role, string Content);\n'),
  csharpFile('IChatClient', 'public interface IChatClient\n{\n    Task<string> CompleteAsync(IReadOnlyList<ChatMessage> messages, CancellationToken cancellationToken = default);\n}\n')
];
const javaShared = () => [
  javaFile('ChatMessage', 'public record ChatMessage(String role, String content) {\n}\n'),
  javaFile('ChatClient', 'import java.io.IOException;\nimport java.util.List;\n\npublic interface ChatClient {\n    String complete(List<ChatMessage> messages) throws IOException, InterruptedException;\n}\n')
];

// Sends the request and returns the parsed body, or throws with the status and the server's explanation.
const CSHARP_SEND = `        using var response = await _http.SendAsync(request, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"{(int)response.StatusCode}: {body}", null, response.StatusCode);
        using var json = JsonDocument.Parse(body);`;
const JAVA_SEND = `        var response = this.http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2) {
            throw new IOException(response.statusCode() + ": " + response.body());
        }
        var json = this.json.readTree(response.body());`;

const javaImports = list => `import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
${list}`;

const csharpProgram = create => csharpFile('Program', `using var http = new HttpClient();
${create}

var answer = await client.CompleteAsync(new[]
{
    new ChatMessage("system", "Answer briefly."),
    new ChatMessage("user", "What is dependency injection?")
});
Console.WriteLine(answer);
`);
const javaExample = create => javaFile('Example', `import java.net.http.HttpClient;
import java.util.List;

public class Example {
    public static void main(String[] args) throws Exception {
        ${create}

        var answer = client.complete(List.of(
                new ChatMessage("system", "Answer briefly."),
                new ChatMessage("user", "What is dependency injection?")));
        System.out.println(answer);
    }
}
`);

function openAiCompatible(provider) {
  return {
    fields: [['model', 'text', provider.model]],
    generate(language, values) {
      const model = modelName(values.model);
      if (language === 'java') {
        const key = provider.env ? `System.getenv("${provider.env}")` : 'null';
        return [
          ...javaShared(),
          javaFile('OpenAiCompatibleClient', `${JACKSON}
${javaImports('import java.util.List;\nimport java.util.Map;')}

public class OpenAiCompatibleClient implements ChatClient {
    private final HttpClient http;
    private final ObjectMapper json = new ObjectMapper();
    private final String baseUrl;
    private final String apiKey;
    private final String model;

    public OpenAiCompatibleClient(HttpClient http, String baseUrl, String apiKey, String model) {
        this.http = http;
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
        this.model = model;
    }

    @Override
    public String complete(List<ChatMessage> messages) throws IOException, InterruptedException {
        var payload = Map.of("model", this.model, "messages", messages);
        var builder = HttpRequest.newBuilder(URI.create(this.baseUrl + "/chat/completions"))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(this.json.writeValueAsString(payload)));
        if (this.apiKey != null) {
            builder.header("Authorization", "Bearer " + this.apiKey);
        }
        var request = builder.build();
${JAVA_SEND}
        return json.path("choices").path(0).path("message").path("content").asText();
    }
}
`),
          javaExample(`var client = new OpenAiCompatibleClient(HttpClient.newHttpClient(),\n                "${provider.url}", ${key}, "${model}");`)
        ];
      }
      const setup = provider.env
        ? `var apiKey = Environment.GetEnvironmentVariable("${provider.env}")\n    ?? throw new InvalidOperationException("Set ${provider.env}");\n`
        : '';
      const key = provider.env ? 'apiKey' : 'null';
      return [
        ...csharpShared,
        csharpFile('OpenAiCompatibleClient', `using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

public sealed class OpenAiCompatibleClient : IChatClient
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
    private readonly string? _apiKey;
    private readonly string _model;

    public OpenAiCompatibleClient(HttpClient http, string baseUrl, string? apiKey, string model)
    {
        _http = http;
        _baseUrl = baseUrl;
        _apiKey = apiKey;
        _model = model;
    }

    public async Task<string> CompleteAsync(IReadOnlyList<ChatMessage> messages, CancellationToken cancellationToken = default)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, $"{_baseUrl}/chat/completions")
        {
            Content = JsonContent.Create(new
            {
                model = _model,
                messages = messages.Select(m => new { role = m.Role, content = m.Content })
            })
        };
        if (_apiKey is not null) request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _apiKey);

${CSHARP_SEND}
        return json.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "";
    }
}
`),
        csharpProgram(`${setup}IChatClient client = new OpenAiCompatibleClient(http, "${provider.url}", ${key}, "${model}");`)
      ];
    }
  };
}

const anthropic = {
  fields: [['model', 'text', 'claude-sonnet-5-6']],
  generate(language, values) {
    const model = modelName(values.model);
    if (language === 'java') {
      return [
        ...javaShared(),
        javaFile('AnthropicClient', `${JACKSON}
${javaImports('import java.util.HashMap;\nimport java.util.List;\nimport java.util.stream.Collectors;')}

/** The Messages API: its own headers, and the system prompt is not a message. */
public class AnthropicClient implements ChatClient {
    private final HttpClient http;
    private final ObjectMapper json = new ObjectMapper();
    private final String baseUrl;
    private final String apiKey;
    private final String model;

    public AnthropicClient(HttpClient http, String baseUrl, String apiKey, String model) {
        this.http = http;
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
        this.model = model;
    }

    @Override
    public String complete(List<ChatMessage> messages) throws IOException, InterruptedException {
        var payload = new HashMap<String, Object>();
        payload.put("model", this.model);
        payload.put("max_tokens", 1024);
        payload.put("messages", messages.stream().filter(m -> !m.role().equals("system")).toList());
        var system = messages.stream().filter(m -> m.role().equals("system")).map(ChatMessage::content)
                .collect(Collectors.joining("\\n"));
        if (!system.isEmpty()) {
            payload.put("system", system);
        }
        var request = HttpRequest.newBuilder(URI.create(this.baseUrl + "/v1/messages"))
                .header("Content-Type", "application/json")
                .header("x-api-key", this.apiKey)
                .header("anthropic-version", "2023-06-01")
                .POST(HttpRequest.BodyPublishers.ofString(this.json.writeValueAsString(payload)))
                .build();
${JAVA_SEND}
        var text = new StringBuilder();
        for (var block : json.path("content")) {
            if (block.path("type").asText().equals("text")) {
                text.append(block.path("text").asText());
            }
        }
        return text.toString();
    }
}
`),
        javaExample(`var client = new AnthropicClient(HttpClient.newHttpClient(),\n                "https://api.anthropic.com", System.getenv("ANTHROPIC_API_KEY"), "${model}");`)
      ];
    }
    return [
      ...csharpShared,
      csharpFile('AnthropicClient', `using System.Net.Http.Json;
using System.Text.Json;

/// <summary>The Messages API: its own headers, and the system prompt is not a message.</summary>
public sealed class AnthropicClient : IChatClient
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
    private readonly string _apiKey;
    private readonly string _model;

    public AnthropicClient(HttpClient http, string baseUrl, string apiKey, string model)
    {
        _http = http;
        _baseUrl = baseUrl;
        _apiKey = apiKey;
        _model = model;
    }

    public async Task<string> CompleteAsync(IReadOnlyList<ChatMessage> messages, CancellationToken cancellationToken = default)
    {
        var payload = new Dictionary<string, object>
        {
            ["model"] = _model,
            ["max_tokens"] = 1024,
            ["messages"] = messages.Where(m => m.Role != "system").Select(m => new { role = m.Role, content = m.Content })
        };
        var system = string.Join("\\n", messages.Where(m => m.Role == "system").Select(m => m.Content));
        if (system.Length > 0) payload["system"] = system;

        using var request = new HttpRequestMessage(HttpMethod.Post, $"{_baseUrl}/v1/messages")
        {
            Content = JsonContent.Create(payload)
        };
        request.Headers.Add("x-api-key", _apiKey);
        request.Headers.Add("anthropic-version", "2023-06-01");

${CSHARP_SEND}
        return string.Concat(json.RootElement.GetProperty("content").EnumerateArray()
            .Where(block => block.GetProperty("type").GetString() == "text")
            .Select(block => block.GetProperty("text").GetString()));
    }
}
`),
      csharpProgram(`var apiKey = Environment.GetEnvironmentVariable("ANTHROPIC_API_KEY")\n    ?? throw new InvalidOperationException("Set ANTHROPIC_API_KEY");\nIChatClient client = new AnthropicClient(http, "https://api.anthropic.com", apiKey, "${model}");`)
    ];
  }
};

const wolfram = {
  fields: [],
  generate(language) {
    if (language === 'java') {
      return [
        javaFile('ComputeClient', 'import java.io.IOException;\n\npublic interface ComputeClient {\n    String ask(String question) throws IOException, InterruptedException;\n}\n'),
        javaFile('WolframAlphaClient', `import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

/** The LLM API answers in plain text, ready to hand to a language model. */
public class WolframAlphaClient implements ComputeClient {
    private final HttpClient http;
    private final String baseUrl;
    private final String appId;

    public WolframAlphaClient(HttpClient http, String baseUrl, String appId) {
        this.http = http;
        this.baseUrl = baseUrl;
        this.appId = appId;
    }

    @Override
    public String ask(String question) throws IOException, InterruptedException {
        // The AppID is part of the address, so do not log it.
        var address = this.baseUrl + "/api/v1/llm-api?appid=" + encode(this.appId) + "&input=" + encode(question);
        var response = this.http.send(HttpRequest.newBuilder(URI.create(address)).build(),
                HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 != 2) {
            throw new IOException(response.statusCode() + ": " + response.body());
        }
        return response.body();
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
`),
        javaFile('Example', `import java.net.http.HttpClient;

public class Example {
    public static void main(String[] args) throws Exception {
        var client = new WolframAlphaClient(HttpClient.newHttpClient(),
                "https://www.wolframalpha.com", System.getenv("WOLFRAM_APP_ID"));
        System.out.println(client.ask("integrate x^2 from 0 to 3"));
    }
}
`)
      ];
    }
    return [
      csharpFile('IComputeClient', 'public interface IComputeClient\n{\n    Task<string> AskAsync(string question, CancellationToken cancellationToken = default);\n}\n'),
      csharpFile('WolframAlphaClient', `/// <summary>The LLM API answers in plain text, ready to hand to a language model.</summary>
public sealed class WolframAlphaClient : IComputeClient
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;
    private readonly string _appId;

    public WolframAlphaClient(HttpClient http, string baseUrl, string appId)
    {
        _http = http;
        _baseUrl = baseUrl;
        _appId = appId;
    }

    public async Task<string> AskAsync(string question, CancellationToken cancellationToken = default)
    {
        // The AppID is part of the address, so do not log it.
        var address = $"{_baseUrl}/api/v1/llm-api?appid={Uri.EscapeDataString(_appId)}&input={Uri.EscapeDataString(question)}";
        using var response = await _http.GetAsync(address, cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"{(int)response.StatusCode}: {body}", null, response.StatusCode);
        return body;
    }
}
`),
      csharpFile('Program', `using var http = new HttpClient();
var appId = Environment.GetEnvironmentVariable("WOLFRAM_APP_ID")
    ?? throw new InvalidOperationException("Set WOLFRAM_APP_ID");
IComputeClient client = new WolframAlphaClient(http, "https://www.wolframalpha.com", appId);
Console.WriteLine(await client.AskAsync("integrate x^2 from 0 to 3"));
`)
    ];
  }
};

export const connectors = {
  ...Object.fromEntries(Object.entries(PROVIDERS).map(([id, p]) => [id, openAiCompatible(p)])),
  anthropic, 'wolfram-alpha': wolfram
};

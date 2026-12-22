var fake = new Fake("""{"choices":[{"message":{"content":"hi"}}]}""");
var client = new OpenAiCompatibleClient(new HttpClient(fake), "http://test/v1", "secret", "m");
Check(await client.CompleteAsync(new[] { new ChatMessage("user", "hello") }) == "hi");
Check(fake.Address == "http://test/v1/chat/completions" && fake.Headers.Contains("Bearer secret"));
Check(fake.Body == """{"model":"m","messages":[{"role":"user","content":"hello"}]}""");

var failing = new OpenAiCompatibleClient(new HttpClient(new Fake("nope", System.Net.HttpStatusCode.Unauthorized)), "http://test", null, "m");
try { await failing.CompleteAsync(Array.Empty<ChatMessage>()); Check(false); }
catch (HttpRequestException e) { Check(e.Message == "401: nope"); }

class Fake(string reply, System.Net.HttpStatusCode status = System.Net.HttpStatusCode.OK) : HttpMessageHandler
{
    public string Address = "", Headers = "", Body = "";
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        Address = request.RequestUri!.ToString();
        Headers = request.Headers.ToString();
        if (request.Content is not null) Body = await request.Content.ReadAsStringAsync(token);
        return new HttpResponseMessage(status) { Content = new StringContent(reply) };
    }
}

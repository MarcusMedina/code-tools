var fake = new Fake("""{"content":[{"type":"thinking","thinking":"x"},{"type":"text","text":"hi"}]}""");
var client = new AnthropicClient(new HttpClient(fake), "http://test", "secret", "m");
Check(await client.CompleteAsync(new[] { new ChatMessage("system", "brief"), new ChatMessage("user", "hello") }) == "hi");
Check(fake.Address == "http://test/v1/messages");
Check(fake.Headers.Contains("x-api-key: secret") && fake.Headers.Contains("anthropic-version: 2023-06-01"));
Check(fake.Body == """{"model":"m","max_tokens":1024,"messages":[{"role":"user","content":"hello"}],"system":"brief"}""");

class Fake(string reply) : HttpMessageHandler
{
    public string Address = "", Headers = "", Body = "";
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        Address = request.RequestUri!.ToString();
        Headers = request.Headers.ToString();
        Body = await request.Content!.ReadAsStringAsync(token);
        return new HttpResponseMessage { Content = new StringContent(reply) };
    }
}

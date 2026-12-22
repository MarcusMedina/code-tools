var fake = new Fake();
var client = new WolframAlphaClient(new HttpClient(fake), "http://test", "my id");
Check(await client.AskAsync("1+1 & more") == "2");
Check(fake.Address == "http://test/api/v1/llm-api?appid=my%20id&input=1%2B1%20%26%20more");

class Fake : HttpMessageHandler
{
    public string Address = "";
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        Address = request.RequestUri!.AbsoluteUri;
        return Task.FromResult(new HttpResponseMessage { Content = new StringContent("2") });
    }
}

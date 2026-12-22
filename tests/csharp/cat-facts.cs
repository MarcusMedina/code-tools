var fake = new Fake("""{"fact":"Cats purr.","length":10}""");
var client = new CatFactClient(new HttpClient(fake), "http://test");
Check(await client.RandomFactAsync() == "Cats purr.");
Check(fake.Address == "http://test/fact");

class Fake(string reply) : HttpMessageHandler
{
    public string Address = "", Headers = "";
    public int Calls;
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        Calls++;
        Address = request.RequestUri!.AbsoluteUri;
        Headers = request.Headers.ToString();
        return Task.FromResult(new HttpResponseMessage { Content = new StringContent(reply) });
    }
}

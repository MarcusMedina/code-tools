var fake = new Fake("""{"base":"EUR","quote":"SEK","rate":11.0123}""");
var client = new ExchangeRateClient(new HttpClient(fake), "http://test");
Check(await client.RateAsync("EUR", "SEK") == 11.0123m);
Check(fake.Address == "http://test/v2/rate/EUR/SEK");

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

var fake = new Fake("""{"current":{"temperature_2m":-1.5,"wind_speed_10m":12.3}}""");
var client = new WeatherClient(new HttpClient(fake), "http://test");
System.Globalization.CultureInfo.CurrentCulture = new System.Globalization.CultureInfo("sv-SE");
Check(await client.CurrentAsync(57.49, 12.08) == new Weather(-1.5, 12.3));
Check(fake.Address == "http://test/v1/forecast?latitude=57.49&longitude=12.08&current=temperature_2m,wind_speed_10m");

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

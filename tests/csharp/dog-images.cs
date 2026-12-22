var fake = new Fake("""{"message":"https://img/dog.jpg","status":"success"}""");
var client = new DogImageClient(new HttpClient(fake), "http://test");
Check((await client.RandomImageAsync()).AbsoluteUri == "https://img/dog.jpg");
Check(fake.Address == "http://test/api/breeds/image/random");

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

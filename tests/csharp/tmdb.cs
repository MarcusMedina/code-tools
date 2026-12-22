var fake = new Fake("""{"results":[{"id":1,"title":"Alien","release_date":"1979-05-25"},{"id":2,"title":"Untitled"}]}""");
var client = new MovieClient(new HttpClient(fake), "secret", "http://test");
var movies = await client.SearchAsync("Alien & co");
Check(movies.Count == 2 && movies[0] == new Movie(1, "Alien", "1979-05-25") && movies[1].ReleaseDate == "");
Check(fake.Headers.Contains("Bearer secret"));
Check(fake.Address == "http://test/3/search/movie?query=Alien%20%26%20co");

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

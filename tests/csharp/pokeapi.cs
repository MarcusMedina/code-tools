var fake = new Fake("""{"id":25,"name":"pikachu","height":4,"weight":60}""");
var client = new PokemonClient(new HttpClient(fake), "http://test");
var first = await client.GetPokemonAsync("Pikachu");
Check(first == new Pokemon(25, "pikachu", 4, 60));
Check(await client.GetPokemonAsync("pikachu") == first && fake.Calls == 1);
Check(fake.Address == "http://test/api/v2/pokemon/pikachu");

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

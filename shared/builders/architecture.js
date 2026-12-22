// The same use case, "place an order", laid out five ways. File names are paths.
import { identifier, pascal } from './common.js';

const file = (name, code) => ({ file: name, code });

function csproj(path, { refs = [], exe = false, web = false } = {}) {
  const props = `    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>${exe ? '\n    <OutputType>Exe</OutputType>' : ''}`;
  const items = refs.length ? `\n  <ItemGroup>\n${refs.map(r => `    <ProjectReference Include="..\\${r}\\${r}.csproj" />`).join('\n')}\n  </ItemGroup>\n` : '';
  return file(path, `<Project Sdk="Microsoft.NET.Sdk${web ? '.Web' : ''}">
  <PropertyGroup>
${props}
  </PropertyGroup>
${items}</Project>
`);
}

const tree = (files, rules) => file('STRUCTURE.txt', `${files.map(f => f.file).sort().join('\n')}\n\nThe rule:\n${rules}\n`);

const orderCs = ns => `namespace ${ns};

public record Order(int Id, decimal Total)
{
    public static Order Create(int id, decimal total) =>
        total > 0 ? new Order(id, total) : throw new ArgumentOutOfRangeException(nameof(total));
}
`;
const orderJava = pkg => `package ${pkg};

import java.math.BigDecimal;

public record Order(int id, BigDecimal total) {
    public Order {
        if (total.signum() <= 0) {
            throw new IllegalArgumentException("total");
        }
    }
}
`;
const storeCs = (ns, using = '') => `${using}namespace ${ns};

public interface IOrderStore
{
    int NextId();
    void Save(Order order);
}
`;
const storeJava = (pkg, imports = '') => `package ${pkg};
${imports}
public interface OrderStore {
    int nextId();

    void save(Order order);
}
`;
const memoryCs = (ns, using = '') => `${using}namespace ${ns};

public class InMemoryOrderStore : IOrderStore
{
    private readonly List<Order> _orders = new();

    public int NextId() => _orders.Count + 1;
    public void Save(Order order) => _orders.Add(order);
}
`;
const memoryJava = (pkg, imports = '') => `package ${pkg};

import java.util.ArrayList;
import java.util.List;
${imports}
public class InMemoryOrderStore implements OrderStore {
    private final List<Order> orders = new ArrayList<>();

    @Override
    public int nextId() {
        return this.orders.size() + 1;
    }

    @Override
    public void save(Order order) {
        this.orders.add(order);
    }
}
`;
const useCaseCs = (ns, type, using = '') => `${using}namespace ${ns};

public class ${type}(IOrderStore store)
{
    public Order Handle(decimal total)
    {
        var order = Order.Create(store.NextId(), total);
        store.Save(order);
        return order;
    }
}
`;
const useCaseJava = (pkg, type, imports = '') => `package ${pkg};

import java.math.BigDecimal;
${imports}
public class ${type} {
    private final OrderStore store;

    public ${type}(OrderStore store) {
        this.store = store;
    }

    public Order handle(BigDecimal total) {
        var order = new Order(this.store.nextId(), total);
        this.store.save(order);
        return order;
    }
}
`;
const mainCs = (usings, create) => `${usings.map(u => `using ${u};`).join('\n')}

var placeOrder = ${create};
var order = placeOrder.Handle(100m);
Console.WriteLine($"Order {order.Id}: {order.Total}");
`;
const mainJava = (pkg, imports, create) => `package ${pkg};

import java.math.BigDecimal;
${imports.map(i => `import ${i};`).join('\n')}

public class Main {
    public static void main(String[] args) {
        var placeOrder = ${create};
        var order = placeOrder.handle(new BigDecimal("100"));
        System.out.println("Order " + order.id() + ": " + order.total());
    }
}
`;

function names(values, language) {
  const name = identifier(pascal(identifier(values.name.trim(), language)), language);
  return { name, pkg: name.toLowerCase() };
}

const make = build => ({
  fields: [['name', 'text', 'Shop']],
  generate: (language, values) => build(language === 'java', names(values, language))
});

const layered = make((java, { name, pkg }) => {
  const files = java ? [
    file(`${pkg}/data/Order.java`, orderJava(`${pkg}.data`)),
    file(`${pkg}/data/OrderStore.java`, storeJava(`${pkg}.data`)),
    file(`${pkg}/data/InMemoryOrderStore.java`, memoryJava(`${pkg}.data`)),
    file(`${pkg}/business/OrderService.java`, useCaseJava(`${pkg}.business`, 'OrderService', `import ${pkg}.data.Order;\nimport ${pkg}.data.OrderStore;\n`)),
    file(`${pkg}/presentation/Main.java`, mainJava(`${pkg}.presentation`, [`${pkg}.business.OrderService`, `${pkg}.data.InMemoryOrderStore`], 'new OrderService(new InMemoryOrderStore())'))
  ] : [
    csproj(`src/${name}.Data/${name}.Data.csproj`),
    file(`src/${name}.Data/Order.cs`, orderCs(`${name}.Data`)),
    file(`src/${name}.Data/IOrderStore.cs`, storeCs(`${name}.Data`)),
    file(`src/${name}.Data/InMemoryOrderStore.cs`, memoryCs(`${name}.Data`)),
    csproj(`src/${name}.Business/${name}.Business.csproj`, { refs: [`${name}.Data`] }),
    file(`src/${name}.Business/OrderService.cs`, useCaseCs(`${name}.Business`, 'OrderService', `using ${name}.Data;\n\n`)),
    csproj(`src/${name}.Presentation/${name}.Presentation.csproj`, { refs: [`${name}.Business`, `${name}.Data`], exe: true }),
    file(`src/${name}.Presentation/Program.cs`, mainCs([`${name}.Business`, `${name}.Data`], 'new OrderService(new InMemoryOrderStore())'))
  ];
  return [tree(files, 'Presentation -> Business -> Data. Everything ends up depending on the data layer.'), ...files];
});

const clean = make((java, { name, pkg }) => {
  const files = java ? [
    file(`${pkg}/domain/Order.java`, orderJava(`${pkg}.domain`)),
    file(`${pkg}/application/OrderStore.java`, storeJava(`${pkg}.application`, `\nimport ${pkg}.domain.Order;\n`)),
    file(`${pkg}/application/PlaceOrder.java`, useCaseJava(`${pkg}.application`, 'PlaceOrder', `import ${pkg}.domain.Order;\n`)),
    file(`${pkg}/infrastructure/InMemoryOrderStore.java`, memoryJava(`${pkg}.infrastructure`, `import ${pkg}.application.OrderStore;\nimport ${pkg}.domain.Order;\n`)),
    file(`${pkg}/app/Main.java`, mainJava(`${pkg}.app`, [`${pkg}.application.PlaceOrder`, `${pkg}.infrastructure.InMemoryOrderStore`], 'new PlaceOrder(new InMemoryOrderStore())'))
  ] : [
    csproj(`src/${name}.Domain/${name}.Domain.csproj`),
    file(`src/${name}.Domain/Order.cs`, orderCs(`${name}.Domain`)),
    csproj(`src/${name}.Application/${name}.Application.csproj`, { refs: [`${name}.Domain`] }),
    file(`src/${name}.Application/IOrderStore.cs`, storeCs(`${name}.Application`, `using ${name}.Domain;\n\n`)),
    file(`src/${name}.Application/PlaceOrder.cs`, useCaseCs(`${name}.Application`, 'PlaceOrder', `using ${name}.Domain;\n\n`)),
    csproj(`src/${name}.Infrastructure/${name}.Infrastructure.csproj`, { refs: [`${name}.Application`] }),
    file(`src/${name}.Infrastructure/InMemoryOrderStore.cs`, memoryCs(`${name}.Infrastructure`, `using ${name}.Application;\nusing ${name}.Domain;\n\n`)),
    csproj(`src/${name}.App/${name}.App.csproj`, { refs: [`${name}.Application`, `${name}.Infrastructure`], exe: true }),
    file(`src/${name}.App/Program.cs`, mainCs([`${name}.Application`, `${name}.Infrastructure`], 'new PlaceOrder(new InMemoryOrderStore())'))
  ];
  return [tree(files, 'Dependencies point inwards. Domain knows nothing about the others; App wires them together.'), ...files];
});

const slice = make((java, { name, pkg }) => {
  const files = java ? [
    file(`${pkg}/features/placeorder/Order.java`, orderJava(`${pkg}.features.placeorder`)),
    file(`${pkg}/features/placeorder/OrderStore.java`, storeJava(`${pkg}.features.placeorder`)),
    file(`${pkg}/features/placeorder/InMemoryOrderStore.java`, memoryJava(`${pkg}.features.placeorder`)),
    file(`${pkg}/features/placeorder/PlaceOrder.java`, useCaseJava(`${pkg}.features.placeorder`, 'PlaceOrder')),
    file(`${pkg}/Main.java`, mainJava(pkg, [`${pkg}.features.placeorder.InMemoryOrderStore`, `${pkg}.features.placeorder.PlaceOrder`], 'new PlaceOrder(new InMemoryOrderStore())'))
  ] : [
    csproj(`src/${name}/${name}.csproj`, { exe: true }),
    file(`src/${name}/Features/PlaceOrder/Order.cs`, orderCs(`${name}.Features.PlaceOrder`)),
    file(`src/${name}/Features/PlaceOrder/IOrderStore.cs`, storeCs(`${name}.Features.PlaceOrder`)),
    file(`src/${name}/Features/PlaceOrder/InMemoryOrderStore.cs`, memoryCs(`${name}.Features.PlaceOrder`)),
    file(`src/${name}/Features/PlaceOrder/PlaceOrderHandler.cs`, useCaseCs(`${name}.Features.PlaceOrder`, 'PlaceOrderHandler')),
    file(`src/${name}/Program.cs`, mainCs([`${name}.Features.PlaceOrder`], 'new PlaceOrderHandler(new InMemoryOrderStore())'))
  ];
  return [tree(files, 'One folder per feature. A change to a feature stays inside its folder.'), ...files];
});

const modular = make((java, { name, pkg }) => {
  const files = java ? [
    file(`${pkg}/billing/Billing.java`, `package ${pkg}.billing;\n\nimport java.math.BigDecimal;\n\n/** The only thing other modules may use. */\npublic interface Billing {\n    String invoice(int orderId, BigDecimal total);\n\n    static Billing create() {\n        return new InvoiceService();\n    }\n}\n`),
    file(`${pkg}/billing/InvoiceService.java`, `package ${pkg}.billing;\n\nimport java.math.BigDecimal;\n\nclass InvoiceService implements Billing {\n    @Override\n    public String invoice(int orderId, BigDecimal total) {\n        return "Invoice for order " + orderId + ": " + total;\n    }\n}\n`),
    file(`${pkg}/orders/OrderModule.java`, `package ${pkg}.orders;\n\nimport java.math.BigDecimal;\nimport ${pkg}.billing.Billing;\n\npublic class OrderModule {\n    private final Billing billing;\n    private int lastId;\n\n    public OrderModule(Billing billing) {\n        this.billing = billing;\n    }\n\n    public String place(BigDecimal total) {\n        return this.billing.invoice(++this.lastId, total);\n    }\n}\n`),
    file(`${pkg}/app/Main.java`, `package ${pkg}.app;\n\nimport java.math.BigDecimal;\nimport ${pkg}.billing.Billing;\nimport ${pkg}.orders.OrderModule;\n\npublic class Main {\n    public static void main(String[] args) {\n        var orders = new OrderModule(Billing.create());\n        System.out.println(orders.place(new BigDecimal("100")));\n    }\n}\n`)
  ] : [
    csproj(`src/${name}.Billing/${name}.Billing.csproj`),
    file(`src/${name}.Billing/IBilling.cs`, `namespace ${name}.Billing;\n\n/// <summary>The only thing other modules may use.</summary>\npublic interface IBilling\n{\n    string Invoice(int orderId, decimal total);\n\n    static IBilling Create() => new InvoiceService();\n}\n`),
    file(`src/${name}.Billing/InvoiceService.cs`, `namespace ${name}.Billing;\n\ninternal class InvoiceService : IBilling\n{\n    public string Invoice(int orderId, decimal total) => $"Invoice for order {orderId}: {total}";\n}\n`),
    csproj(`src/${name}.Orders/${name}.Orders.csproj`, { refs: [`${name}.Billing`] }),
    file(`src/${name}.Orders/OrderModule.cs`, `using ${name}.Billing;\n\nnamespace ${name}.Orders;\n\npublic class OrderModule(IBilling billing)\n{\n    private int _lastId;\n\n    public string Place(decimal total) => billing.Invoice(++_lastId, total);\n}\n`),
    csproj(`src/${name}.App/${name}.App.csproj`, { refs: [`${name}.Billing`, `${name}.Orders`], exe: true }),
    file(`src/${name}.App/Program.cs`, `using ${name}.Billing;\nusing ${name}.Orders;\n\nvar orders = new OrderModule(IBilling.Create());\nConsole.WriteLine(orders.Place(100m));\n`)
  ];
  return [tree(files, 'One process. A module shows one public interface; everything else is internal.'), ...files];
});

const microservices = make((java, { name, pkg }) => {
  const files = java ? [
    file(`${pkg}/billing/BillingService.java`, `package ${pkg}.billing;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;

public class BillingService {
    public static void main(String[] args) throws Exception {
        var port = Integer.parseInt(System.getenv().getOrDefault("PORT", "5002"));
        var server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/invoices", exchange -> {
            var total = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            var body = ("Invoice: " + total).getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
    }
}
`),
    file(`${pkg}/orders/OrderService.java`, `package ${pkg}.orders;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

public class OrderService {
    public static void main(String[] args) throws Exception {
        var port = Integer.parseInt(System.getenv().getOrDefault("PORT", "5001"));
        var billing = System.getenv().getOrDefault("BILLING_URL", "http://localhost:5002");
        var http = HttpClient.newHttpClient();
        var server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/orders", exchange -> {
            var request = HttpRequest.newBuilder(URI.create(billing + "/invoices"))
                    .timeout(Duration.ofSeconds(5))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(exchange.getRequestBody().readAllBytes()))
                    .build();
            var status = 200;
            String text;
            try {
                text = http.send(request, HttpResponse.BodyHandlers.ofString()).body();
            } catch (IOException | InterruptedException e) {
                // The network is part of the design now.
                status = 503;
                text = "Billing is unavailable";
            }
            var body = text.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
    }
}
`)
  ] : [
    csproj(`src/${name}.Billing/${name}.Billing.csproj`, { web: true }),
    file(`src/${name}.Billing/Program.cs`, `var app = WebApplication.CreateBuilder(args).Build();

app.MapPost("/invoices", (InvoiceRequest request) => $"Invoice: {request.Total}");

app.Run();

record InvoiceRequest(decimal Total);
`),
    csproj(`src/${name}.Orders/${name}.Orders.csproj`, { web: true }),
    file(`src/${name}.Orders/Program.cs`, `var builder = WebApplication.CreateBuilder(args);
var billing = builder.Configuration["BILLING_URL"] ?? "http://localhost:5002";
var app = builder.Build();
var http = new HttpClient { BaseAddress = new Uri(billing), Timeout = TimeSpan.FromSeconds(5) };

app.MapPost("/orders", async (OrderRequest order) =>
{
    try
    {
        var response = await http.PostAsJsonAsync("/invoices", order);
        response.EnsureSuccessStatusCode();
        return Results.Text(await response.Content.ReadAsStringAsync());
    }
    catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
    {
        // The network is part of the design now.
        return Results.Text("Billing is unavailable", statusCode: 503);
    }
});

app.Run();

record OrderRequest(decimal Total);
`)
  ];
  return [tree(files, 'Separate processes that only talk over the network. No shared code and no shared database.'), ...files];
});

export const architecture = { layered, 'clean-architecture': clean, 'vertical-slice': slice, 'modular-monolith': modular, microservices };

public sealed class Customer : IEquatable<Customer>
{
    public Guid Id { get; }
    public string Name { get; private set; }

    public Customer(string name) : this(Guid.NewGuid(), name) { }

    public Customer(Guid id, string name)
    {
        Id = id;
        Name = Require(name);
    }

    public void Rename(string name) => Name = Require(name);

    public bool Equals(Customer? other) => other is not null && Id == other.Id;
    public override bool Equals(object? obj) => Equals(obj as Customer);
    public override int GetHashCode() => Id.GetHashCode();

    private static string Require(string name) =>
        string.IsNullOrWhiteSpace(name) ? throw new ArgumentException("A name is required.", nameof(name)) : name;
}

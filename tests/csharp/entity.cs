var a = new Customer("Ada");
Check(!a.Equals(new Customer("Ada")) && a.Equals(new Customer(a.Id, "Other")));
Throws<ArgumentException>(() => a.Rename(" "));

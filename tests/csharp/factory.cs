Check(NotifierFactory.Create("SMS").Send("hi") == "sms: hi");
Throws<ArgumentException>(() => NotifierFactory.Create("pigeon"));

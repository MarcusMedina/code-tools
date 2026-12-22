Check(NotifierFactory.Create(NotifierKind.Email) is EmailNotifier);
Check(NotifierFactory.Create(NotifierKind.Push) is PushNotifier);
Throws<ArgumentOutOfRangeException>(() => NotifierFactory.Create((NotifierKind)99));

var history = new EditorHistory();
var spy = new Spy();
Check(!history.Undo());
history.Run(spy);
Check(spy.Value == 1 && history.Undo() && spy.Value == 0 && !history.Undo());

class Spy : IEditorCommand { public int Value; public void Execute() => Value++; public void Undo() => Value--; }

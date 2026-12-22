var pipeline = new TextPipelineBuilder().Use(new Append("a")).Use(new TrimTextStep()).Use(new Append("b")).Build();
Check(pipeline.Run("x") == "xab");

class Append(string text) : ITextStep { public string Run(string input) => input + text; }

public class Test {
    public static void main(String[] args) {
        var pipeline = new TextPipelineBuilder().use(s -> s + "a").use(new TrimTextStep()).use(s -> s + "b").build();
        if (!pipeline.run("x").equals("xab")) {
            throw new AssertionError();
        }
    }
}

import java.math.BigDecimal;

public class Test {
    public static void main(String[] args) {
        try {
            ApproverChain.create().approve(BigDecimal.TEN);
            throw new AssertionError("expected the end of the chain");
        } catch (IllegalStateException expected) {
            // every stub passed it on
        }
        var first = new TeamLeadApprover();
        first.setNext(new Approver() {
            @Override
            public String approve(BigDecimal amount) {
                return "yes";
            }
        });
        if (!first.approve(BigDecimal.TEN).equals("yes")) {
            throw new AssertionError();
        }
    }
}

// The stubs take nothing, so a request falls through the whole chain.
Throws<InvalidOperationException>(() => ApproverChain.Create().Approve(10m));
var first = new TeamLeadApprover();
first.SetNext(new Yes());
Check(first.Approve(10m) == "yes");

class Yes : Approver { public override string Approve(decimal amount) => "yes"; }

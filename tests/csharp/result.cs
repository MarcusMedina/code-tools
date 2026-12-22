Check(Result<int>.Ok(2).Match(v => v * 2, _ => 0) == 4);
Check(Result<int>.Fail("no").Match(_ => "", e => e) == "no");

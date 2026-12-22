Check(new ShippingCalculator(new StandardShipping()).Total(100, 2) == 159);
Check(new ShippingCalculator(new ExpressShipping()).Total(100, 2) == 219);

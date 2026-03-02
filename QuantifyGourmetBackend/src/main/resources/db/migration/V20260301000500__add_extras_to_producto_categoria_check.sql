ALTER TABLE productos DROP CONSTRAINT IF EXISTS productos_categoria_check;

ALTER TABLE productos ADD CONSTRAINT productos_categoria_check
    CHECK (
        categoria IN (
            'SEGUNDOS', 'SOPAS', 'LICORES', 'REFRESCOS', 'COMBOS',
            'POLLOS', 'PARRILLAS', 'CHAUFAS', 'GASEOSAS', 'MATES',
            'ENTRADAS', 'BEBIDAS', 'POSTRES', 'EXTRAS'
        )
    );

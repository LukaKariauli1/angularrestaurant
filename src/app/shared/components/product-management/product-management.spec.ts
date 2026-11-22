import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Api } from '../../../core/services/api';
import { ProductManagement } from './product-management';

describe('ProductManagement', () => {
  let fixture: ComponentFixture<ProductManagement>;
  const products = [
    { id: 5, name: 'Soup', description: 'Onion soup', price: 12, image: null, canDelete: true },
  ];
  const createProduct = vi.fn(() =>
    of({ data: { id: 6, name: 'Salad', description: 'Fresh', price: 8, image: null } }),
  );
  const updateProduct = vi.fn(() => of({ data: { isSuccess: true } }));
  const deleteProduct = vi.fn(() => of({ data: { isSuccess: true } }));

  beforeEach(async () => {
    createProduct.mockClear();
    updateProduct.mockClear();
    deleteProduct.mockClear();
    await TestBed.configureTestingModule({
      imports: [ProductManagement],
      providers: [
        {
          provide: Api,
          useValue: {
            getProducts: () => of({ data: { products, hasMore: false } }),
            getCategories: () => of({ data: [{ id: 1, name: 'Starters', canDelete: false }] }),
            getProduct: () =>
              of({
                data: {
                  ...products[0],
                  vegetarian: true,
                  spiciness: 1,
                  method: 'Cook gently',
                  ingredients: ['Onion'],
                  categoryId: 1,
                },
              }),
            createProduct,
            updateProduct,
            deleteProduct,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductManagement);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('creates a product with the API request fields', () => {
    const component = fixture.componentInstance;
    component.form.setValue({
      name: '  Salad ',
      description: ' Fresh greens ',
      price: 8,
      vegetarian: true,
      spiciness: 0,
      image: '',
      method: '',
      ingredients: ' lettuce, tomato ',
      categoryId: 1,
    });

    component.saveProduct();
    fixture.detectChanges();

    expect(createProduct).toHaveBeenCalledWith({
      name: 'Salad',
      description: 'Fresh greens',
      vegetarian: true,
      spiciness: 0,
      price: 8,
      image: null,
      method: null,
      ingredients: ['lettuce', 'tomato'],
      categoryId: 1,
    });
    expect(component.message()).toBe('Product created.');
  });

  it('loads details before editing and sends the update request', () => {
    const component = fixture.componentInstance;
    component.editProduct(products[0]);
    expect(component.editingProductId()).toBe(5);
    expect(component.form.controls.ingredients.value).toBe('Onion');

    component.form.controls.price.setValue(14);
    component.saveProduct();
    fixture.detectChanges();

    expect(updateProduct).toHaveBeenCalledWith(
      5,
      expect.objectContaining({ price: 14, categoryId: 1 }),
    );
    expect(component.message()).toBe('Product updated.');
  });

  it('confirms deletion before calling the API', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.componentInstance.deleteProduct(products[0]);
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalled();
    expect(deleteProduct).toHaveBeenCalledWith(5);
    expect(fixture.componentInstance.message()).toBe('Product deleted.');

    confirm.mockRestore();
  });
});

import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AppUser } from '../../../domain/entities/user.entity';
import { SessionStore } from '../../state/session.store';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  const sendPasswordResetEmail = vi.fn();
  const login = vi.fn();
  let navigate: ReturnType<typeof vi.spyOn>;

  const makeUser = (overrides: Partial<AppUser> = {}): AppUser => ({
    uid: 'u-1',
    email: 'user@fundacion.org',
    displayName: 'Usuario Prueba',
    role: 'user',
    status: 'approved',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  });

  beforeEach(async () => {
    sendPasswordResetEmail.mockReset();
    login.mockReset();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        {
          provide: SessionStore,
          useValue: {
            sessionError: () => null,
            sendPasswordResetEmail,
            login,
          },
        },
        provideRouter([]),
      ],
    }).compileComponents();
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  const fillAndSubmit = async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const component = fixture.componentInstance;
    component.form.controls.email.setValue('user@fundacion.org');
    component.form.controls.password.setValue('secret123');
    await component.submit();
    return component;
  };

  it('does not reveal whether an account exists during password recovery', async () => {
    sendPasswordResetEmail.mockRejectedValue({ code: 'auth/user-not-found' });
    const component = TestBed.createComponent(LoginComponent).componentInstance;
    component.form.controls.email.setValue('unknown@example.com');
    component.startPasswordRecovery();

    await component.submit();

    expect(sendPasswordResetEmail).toHaveBeenCalledWith('unknown@example.com');
    expect(component.recoveryMessage()).toContain('Si la cuenta existe');
    expect(component.errorMessage()).toBe('');
  });

  it('navigates an approved admin to the dashboard after a successful login', async () => {
    login.mockResolvedValue(makeUser({ role: 'admin' }));

    await fillAndSubmit();

    expect(login).toHaveBeenCalledWith('user@fundacion.org', 'secret123');
    expect(navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('navigates an approved regular user to their profile', async () => {
    login.mockResolvedValue(makeUser());

    await fillAndSubmit();

    expect(navigate).toHaveBeenCalledWith(['/profile']);
  });

  it('navigates a non-approved account to the pending status screen', async () => {
    login.mockResolvedValue(makeUser({ status: 'pending' }));

    await fillAndSubmit();

    expect(navigate).toHaveBeenCalledWith(['/pending']);
  });

  it('stays on the login screen and shows an error when credentials are invalid', async () => {
    login.mockRejectedValue({ code: 'auth/invalid-credential' });

    const component = await fillAndSubmit();

    expect(navigate).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('correo o la contraseña');
    expect(component.loading()).toBe(false);
  });
});

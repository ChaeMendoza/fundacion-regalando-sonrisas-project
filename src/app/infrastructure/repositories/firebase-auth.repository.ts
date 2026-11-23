import { Injectable, inject } from '@angular/core';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { LegalAcceptanceVersions } from '../../domain/entities/legal-document.entity';
import { AppUser } from '../../domain/entities/user.entity';
import {
  AuthRepository,
  AuthStateListener,
  Unsubscribe,
} from '../../domain/repositories/auth.repository';
import { LegalAcceptanceRepository } from '../../domain/repositories/legal-acceptance.repository';
import {
  UnsubscribeUserProfile,
  UserProfileRepository,
} from '../../domain/repositories/user-profile.repository';
import { FirebaseAppService } from '../firebase/firebase-app.service';

@Injectable({ providedIn: 'root' })
export class FirebaseAuthRepository extends AuthRepository {
  private readonly firebaseAppService = inject(FirebaseAppService);
  private readonly userProfiles = inject(UserProfileRepository);
  private readonly legalAcceptances = inject(LegalAcceptanceRepository);
  private readonly listeners = new Set<AuthStateListener>();
  private currentUser: AppUser | null = null;
  private profileUnsubscribe: UnsubscribeUserProfile | null = null;
  private authStateVersion = 0;
  private initialStateResolved = false;
  private authStateError: Error | null = null;
  private resolveInitialState!: (user: AppUser | null) => void;
  private readonly initialState = new Promise<AppUser | null>((resolve) => {
    this.resolveInitialState = resolve;
  });

  constructor() {
    super();
    this.listenToFirebaseAuthState();
  }

  getCurrentUser(): AppUser | null {
    return this.currentUser;
  }

  waitForInitialState(): Promise<AppUser | null> {
    return this.initialState;
  }

  observeAuthState(listener: AuthStateListener): Unsubscribe {
    this.listeners.add(listener);
    if (this.initialStateResolved) {
      listener(this.currentUser, this.authStateError ?? undefined);
    }
    return () => this.listeners.delete(listener);
  }

  async login(email: string, password: string): Promise<AppUser> {
    const credential = await signInWithEmailAndPassword(
      this.firebaseAppService.auth,
      email,
      password,
    );
    if (this.firebaseAppService.auth.currentUser?.uid !== credential.user.uid) {
      // La sesión cambió mientras se autenticaba: no publicamos un usuario obsoleto.
      throw new Error('La sesión cambió durante el inicio de sesión. Inténtalo de nuevo.');
    }

    const version = ++this.authStateVersion;
    const user = await this.resolveFirebaseUser(credential.user, version);
    if (this.firebaseAppService.auth.currentUser?.uid !== credential.user.uid) {
      throw new Error('La sesión cambió durante el inicio de sesión. Inténtalo de nuevo.');
    }

    // Publicamos siempre el usuario resuelto antes de resolver el login: la UI y
    // los guards deben ver la misma sesión aunque onAuthStateChanged esté en curso.
    this.setUser(user);
    this.subscribeToProfileChanges(credential.user, this.authStateVersion);
    return user;
  }

  async register(
    displayName: string,
    email: string,
    password: string,
    legal: LegalAcceptanceVersions,
  ): Promise<void> {
    const credential = await createUserWithEmailAndPassword(
      this.firebaseAppService.auth,
      email,
      password,
    );

    try {
      // La evidencia se crea ANTES del perfil: si falla, no se completa el registro.
      await this.legalAcceptances.create({
        uid: credential.user.uid,
        termsVersion: legal.termsVersion,
        privacyVersion: legal.privacyVersion,
        termsAccepted: true,
        privacyInformationAcknowledged: true,
      });
      await updateProfile(credential.user, { displayName });
      const version = ++this.authStateVersion;
      const profile = this.toAppUser(credential.user, displayName);
      const savedProfile = await this.createProfileIfMissing(profile);
      this.setUser(savedProfile);
      this.subscribeToProfileChanges(credential.user, version);
    } catch (error) {
      // Evita dejar una cuenta de Authentication huérfana, sin evidencias y sin perfil.
      await deleteUser(credential.user).catch(() => undefined);
      throw error;
    }
  }

  async logout(): Promise<void> {
    this.clearProfileSubscription();
    await signOut(this.firebaseAppService.auth);
  }

  async sendPasswordResetEmail(email: string): Promise<void> {
    await sendPasswordResetEmail(this.firebaseAppService.auth, email);
  }

  private setUser(user: AppUser | null): void {
    this.currentUser = user;
    this.authStateError = null;
    if (!this.initialStateResolved) {
      this.initialStateResolved = true;
      this.resolveInitialState(user);
    }
    this.listeners.forEach((listener) => listener(user));
  }

  private setAuthError(error: Error): void {
    this.authStateVersion++;
    this.clearProfileSubscription();
    this.currentUser = null;
    this.authStateError = error;
    if (!this.initialStateResolved) {
      this.initialStateResolved = true;
      this.resolveInitialState(null);
    }
    this.listeners.forEach((listener) => listener(null, error));
  }

  private clearProfileSubscription(): void {
    if (this.profileUnsubscribe) {
      this.profileUnsubscribe();
      this.profileUnsubscribe = null;
    }
  }

  private subscribeToProfileChanges(fbUser: FirebaseUser, version: number): void {
    this.clearProfileSubscription();
    if (typeof this.userProfiles.observeById !== 'function') {
      return;
    }

    this.profileUnsubscribe = this.userProfiles.observeById(
      fbUser.uid,
      (profile) => {
        if (version !== this.authStateVersion || !profile) {
          return;
        }

        const prevRole = this.currentUser?.role;
        const prevStatus = this.currentUser?.status;

        const sessionUser: AppUser = {
          ...profile,
          email: fbUser.email || profile.email,
          displayName: profile.displayName || fbUser.displayName || 'Usuario Fundación',
          photoUrl: fbUser.photoURL || profile.photoUrl,
          phoneNumber: fbUser.phoneNumber || profile.phoneNumber,
        };

        if (prevRole !== sessionUser.role || prevStatus !== sessionUser.status) {
          // Refresca el token JWT en caso de que también hayan cambiado los Custom Claims
          void fbUser.getIdToken(true).catch(() => undefined);
        }

        this.setUser(sessionUser);
      },
      (err) => {
        console.warn(
          `Error al observar cambios en tiempo real del perfil de usuario (${this.errorCode(err)})`,
        );
      },
    );
  }

  private listenToFirebaseAuthState(): void {
    try {
      onAuthStateChanged(
        this.firebaseAppService.auth,
        (fbUser: FirebaseUser | null) => {
          const version = ++this.authStateVersion;
          if (fbUser) {
            void this.resolveFirebaseUser(fbUser, version).then(() => {
              if (version === this.authStateVersion) {
                this.subscribeToProfileChanges(fbUser, version);
              }
            });
          } else {
            this.clearProfileSubscription();
            this.setUser(null);
          }
        },
        (err: Error) => {
          console.error(
            `No se pudo observar el estado de autenticación de Firebase (${this.errorCode(err)})`,
          );
          this.setAuthError(err);
        },
      );
    } catch (err) {
      console.error(
        `No se pudo iniciar la observación de Firebase Authentication (${this.errorCode(err)})`,
      );
      this.setAuthError(err instanceof Error ? err : new Error('Error de autenticación.'));
    }
  }

  private async resolveFirebaseUser(user: FirebaseUser, version: number): Promise<AppUser> {
    try {
      let profile = await this.userProfiles.findById(user.uid);
      if (!profile) {
        profile = await this.createProfileIfMissing(this.toAppUser(user));
      }

      const sessionUser: AppUser = {
        ...profile,
        email: user.email || profile.email,
        displayName: profile.displayName || user.displayName || 'Usuario Fundación',
        photoUrl: user.photoURL || profile.photoUrl,
        phoneNumber: user.phoneNumber || profile.phoneNumber,
      };
      if (version === this.authStateVersion) {
        this.setUser(sessionUser);
      }
      return sessionUser;
    } catch (err) {
      console.error(`No se pudo recuperar el perfil de acceso del usuario (${this.errorCode(err)})`);
      const pendingUser = this.toAppUser(user);
      if (version === this.authStateVersion) {
        this.setUser(pendingUser);
      }
      return pendingUser;
    }
  }

  private async createProfileIfMissing(profile: AppUser): Promise<AppUser> {
    // Ninguna cuenta creada fuera del formulario de registro debe obtener un
    // perfil automáticamente sin las evidencias de aceptación correspondientes.
    const hasAcceptance = await this.legalAcceptances.hasCurrentAcceptance(profile.uid);
    if (!hasAcceptance) {
      return profile;
    }

    try {
      await this.userProfiles.createPendingProfile(profile);
      return profile;
    } catch (err) {
      const existingProfile = await this.userProfiles.findById(profile.uid);
      if (existingProfile) {
        return existingProfile;
      }
      throw err;
    }
  }

  /** Registra sólo códigos de error: nunca credenciales, tokens ni datos del usuario. */
  private errorCode(error: unknown): string {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code) {
      return String(error.code);
    }
    return error instanceof Error ? error.name : 'desconocido';
  }

  private toAppUser(user: FirebaseUser, overrideDisplayName?: string): AppUser {
    const now = new Date().toISOString();
    return {
      uid: user.uid,
      email: user.email || '',
      displayName: overrideDisplayName || user.displayName || 'Usuario Fundación',
      role: 'user',
      status: 'pending',
      photoUrl: user.photoURL || undefined,
      phoneNumber: user.phoneNumber || undefined,
      createdAt: user.metadata.creationTime
        ? new Date(user.metadata.creationTime).toISOString()
        : now,
      updatedAt: now,
      approvedAt: null,
      approvedBy: null,
      updatedBy: user.uid,
      rejectionReason: null,
    };
  }
}

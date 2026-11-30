package gn.prl.folio.securite;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.function.Supplier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.csrf.XorCsrfTokenRequestAttributeHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
public class SecuriteConfig {

	@Bean
	PasswordEncoder encodeur() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	SecurityFilterChain chaine(HttpSecurity http, @Value("${server.servlet.session.cookie.secure:true}") boolean secure)
			throws Exception {
		var post = PathPatternRequestMatcher.withDefaults();
		var jetons = CookieCsrfTokenRepository.withHttpOnlyFalse();
		jetons.setCookieCustomizer(c -> c.secure(secure).sameSite("Strict"));
		return http
			.authorizeHttpRequests(a -> a
				// Les réponses d'erreur (404…) des routes publiques ne doivent pas devenir des 401.
				.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
				.requestMatchers(HttpMethod.GET, "/api/public/**", "/api/cv", "/api/fichiers/**", "/actuator/health")
				.permitAll()
				.requestMatchers(HttpMethod.POST, "/api/contact", "/api/stats/vue", "/api/admin/connexion")
				.permitAll()
				.anyRequest().authenticated())
			// Jeton lu dans l'en-tête X-XSRF-TOKEN (Angular), cookie XSRF-TOKEN lisible par le front.
			// Exemptés : les POST publics sans session, et la connexion (pas encore de jeton ; le CSRF de
			// connexion est neutralisé par le cookie de session SameSite=Strict).
			.csrf(c -> c.csrfTokenRepository(jetons)
				.csrfTokenRequestHandler(new JetonSpa())
				.ignoringRequestMatchers(post.matcher(HttpMethod.POST, "/api/contact"),
						post.matcher(HttpMethod.POST, "/api/stats/vue"),
						post.matcher(HttpMethod.POST, "/api/admin/connexion")))
			// Pose le cookie XSRF-TOKEN sur les réponses /api/admin/** (même 401), jamais sur les routes publiques.
			.addFilterAfter(new OncePerRequestFilter() {
				@Override
				protected void doFilterInternal(HttpServletRequest requete, HttpServletResponse reponse,
						jakarta.servlet.FilterChain suite) throws jakarta.servlet.ServletException, IOException {
					if (requete.getAttribute(CsrfToken.class.getName()) instanceof CsrfToken jeton) {
						jeton.getToken();
					}
					suite.doFilter(requete, reponse);
				}

				@Override
				protected boolean shouldNotFilter(HttpServletRequest requete) {
					return !requete.getRequestURI().startsWith("/api/admin/");
				}
			}, CsrfFilter.class)
			// Un 401 anonyme ne doit pas créer de session pour mémoriser la requête.
			.requestCache(c -> c.disable())
			.formLogin(AbstractHttpConfigurer::disable)
			.httpBasic(AbstractHttpConfigurer::disable)
			.logout(l -> l.logoutRequestMatcher(post.matcher(HttpMethod.POST, "/api/admin/deconnexion"))
				.deleteCookies("JSESSIONID")
				.logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
			// Réponses JSON : ni redirection, ni page de connexion, ni fenêtre d'authentification du navigateur.
			.exceptionHandling(e -> e
				.authenticationEntryPoint(
						(requete, reponse, ex) -> json(reponse, 401, "Authentification requise."))
				.accessDeniedHandler((requete, reponse, ex) -> json(reponse, 403, "Accès refusé.")))
			.build();
	}

	/**
	 * Gestionnaire « Single-Page Applications » de la documentation Spring Security : en-tête X-XSRF-TOKEN brut
	 * (Angular), sinon paramètre masqué (XOR). Contrairement à {@code csrf().spa()}, le jeton reste différé
	 * (nom d'attribut fixé) : aucun cookie XSRF-TOKEN sur les routes publiques.
	 */
	static final class JetonSpa implements CsrfTokenRequestHandler {

		private final CsrfTokenRequestHandler brut = new CsrfTokenRequestAttributeHandler();

		private final XorCsrfTokenRequestAttributeHandler xor = new XorCsrfTokenRequestAttributeHandler();

		JetonSpa() {
			xor.setCsrfRequestAttributeName("_csrf");
		}

		@Override
		public void handle(HttpServletRequest requete, HttpServletResponse reponse, Supplier<CsrfToken> jeton) {
			xor.handle(requete, reponse, jeton);
		}

		@Override
		public String resolveCsrfTokenValue(HttpServletRequest requete, CsrfToken jeton) {
			return StringUtils.hasText(requete.getHeader(jeton.getHeaderName()))
					? brut.resolveCsrfTokenValue(requete, jeton) : xor.resolveCsrfTokenValue(requete, jeton);
		}
	}

	private static void json(HttpServletResponse reponse, int statut, String erreur) throws IOException {
		reponse.setStatus(statut);
		reponse.setContentType(MediaType.APPLICATION_JSON_VALUE);
		reponse.setCharacterEncoding("UTF-8");
		reponse.getWriter().write("{\"erreur\":\"" + erreur + "\"}");
	}
}

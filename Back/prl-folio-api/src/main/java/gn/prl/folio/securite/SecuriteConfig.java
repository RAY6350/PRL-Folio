package gn.prl.folio.securite;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecuriteConfig {

	static final String[] ROUTES_PUBLIQUES = { "/api/public/**", "/api/contact", "/api/stats/**", "/api/cv",
			"/api/fichiers/**", "/actuator/health" };

	@Bean
	SecurityFilterChain chaine(HttpSecurity http) throws Exception {
		return http
			.authorizeHttpRequests(a -> a
				// Les réponses d'erreur (404…) des routes publiques ne doivent pas devenir des 401.
				.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
				.requestMatchers(ROUTES_PUBLIQUES).permitAll()
				.anyRequest().authenticated())
			.csrf(c -> c.ignoringRequestMatchers(ROUTES_PUBLIQUES))
			.formLogin(AbstractHttpConfigurer::disable)
			.httpBasic(AbstractHttpConfigurer::disable)
			// 401 en JSON : ni redirection, ni page de connexion, ni fenêtre d'authentification du navigateur.
			.exceptionHandling(e -> e.authenticationEntryPoint((requete, reponse, ex) -> {
				reponse.setStatus(401);
				reponse.setContentType(MediaType.APPLICATION_JSON_VALUE);
				reponse.setCharacterEncoding("UTF-8");
				reponse.getWriter().write("{\"erreur\":\"Authentification requise.\"}");
			}))
			.build();
	}
}
